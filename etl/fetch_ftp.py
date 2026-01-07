import ftplib
import re
from datetime import datetime, timedelta
from pathlib import Path
import json
import pytz
import schedule
import time
import threading
import logging
import signal
import sys

class ArgoFTPFetcher:
    def __init__(self):
        """
        Initialize the FTP fetcher with configuration settings.
        
        Flow: Sets up all necessary paths and configurations for the fetcher
        - Defines the FTP server details (IFREMER ARGO database)
        - Sets up local project directory structure
        - Creates data/raw directory if it doesn't exist
        - Creates etl/logs directory for log files
        """
        # FTP server configuration for ARGO ocean data
        self.base_url = "ftp.ifremer.fr"
        self.base_path = "/ifremer/argo/geo/indian_ocean"
        
        # IST timezone for proper timestamp logging
        self.ist = pytz.timezone('Asia/Kolkata')
        
        # Local directory setup - gets the project root (FloatChat_v1)
        self.project_root = Path(__file__).parent.parent  # Goes up from etl/ to FloatChat_v1/
        self.raw_data_dir = self.project_root / "data" / "raw"  # Creates path: FloatChat_v1/data/raw/
        self.logs_dir = self.project_root / "etl" / "logs"  # Creates path: FloatChat_v1/etl/logs/
        self.log_file = self.logs_dir / "fetched_files.json"  # Log file: FloatChat_v1/etl/logs/fetched_files.json
        
        # Create the directories if they don't exist
        self.raw_data_dir.mkdir(parents=True, exist_ok=True)
        self.logs_dir.mkdir(parents=True, exist_ok=True)
        
        # Setup logging for scheduler
        self.setup_logging()
        
        # Scheduler control flags
        self.running = False
        self.scheduler_thread = None

    def setup_logging(self):
        """
        Setup logging configuration for the scheduler.
        """
        log_format = '%(asctime)s - %(levelname)s - %(message)s'
        logging.basicConfig(
            level=logging.INFO,
            format=log_format,
            handlers=[
                logging.FileHandler(self.logs_dir / "scheduler.log"),
                logging.StreamHandler()
            ]
        )
        self.logger = logging.getLogger(__name__)

    def load_fetched_files_log(self):
        """
        Load the history of already downloaded files to avoid duplicates.
        
        Flow: Checks if log file exists in etl/logs/ and loads previously fetched files list
        Returns: List of file identifiers that have been downloaded before
        """
        if self.log_file.exists():
            with open(self.log_file, 'r') as f:
                return json.load(f)
        return []  # Return empty list if no log file exists yet

    def save_fetched_files_log(self, fetched_files):
        """
        Save the updated list of fetched files to prevent re-downloading.
        
        Flow: Writes the updated fetched files list back to JSON log file in etl/logs/
        """
        with open(self.log_file, 'w') as f:
            json.dump(fetched_files, f, indent=2)

    def get_directory_path(self, target_date):
        """
        Generate the FTP directory path based on date.
        
        Flow: Creates FTP path structure /ifremer/argo/geo/indian_ocean/YYYY/MM/
        Example: For Sept 2025 -> /ifremer/argo/geo/indian_ocean/2025/09/
        
        Args: target_date - datetime object for the month we want to check
        Returns: String path for FTP directory
        """
        year = target_date.strftime("%Y")   # Extract year (e.g., "2025")
        month = target_date.strftime("%m")  # Extract month with zero padding (e.g., "09")
        return f"{self.base_path}/{year}/{month}/"

    def extract_date_from_filename(self, filename):
        """
        Extract date from NetCDF filename (format: YYYYMMDD).
        
        Flow: Uses regex to find 8-digit date pattern in filename
        Example: "20250923_prof.nc" -> extracts "20250923" -> converts to datetime
        
        Args: filename - string name of the file
        Returns: datetime object or None if no valid date found
        """
        date_pattern = r'(\d{8})'  # Regex pattern to match exactly 8 digits
        match = re.search(date_pattern, filename)
        if match:
            try:
                # Convert the 8-digit string to datetime object
                return datetime.strptime(match.group(1), "%Y%m%d")
            except ValueError:
                return None  # Return None if date conversion fails
        return None

    def get_second_latest_file(self, files):
        """
        Find the second latest NetCDF file from the file list.
        
        Flow: 
        1. Filter only .nc files
        2. Extract dates from each filename
        3. Sort files by date (newest first)
        4. Return the second item (skip the latest, get 2nd latest)
        
        Why 2nd latest? The latest file might still be updating during the day,
        so we take the previous day's complete file.
        
        Args: files - list of filenames from FTP directory
        Returns: filename of second latest file or None if less than 2 files
        """
        dated_files = []
        
        # Process each file in the directory
        for filename in files:
            if filename.endswith('.nc'):  # Only process NetCDF files
                file_date = self.extract_date_from_filename(filename)
                if file_date:
                    # Create tuple of (date, filename) for sorting
                    dated_files.append((file_date, filename))
        
        # Need at least 2 files to get "second latest"
        if len(dated_files) < 2:
            return None
        
        # Sort by date, newest first (reverse=True)
        dated_files.sort(key=lambda x: x[0], reverse=True)
        
        # Return filename of second latest file (index 1, since 0 is latest)
        return dated_files[1][1]

    def fetch_second_latest_data(self):
        """
        Main method that orchestrates the entire fetch process.
        
        Flow:
        1. Load log of previously fetched files from etl/logs/
        2. Connect to FTP server
        3. Try current month first, then previous month only if current month has less than 2 files
        4. Find second latest file in the directory
        5. Check if file was already downloaded
        6. Download file to data/raw/ with original name
        7. Update log in etl/logs/ with new download
        8. Return path to downloaded file
        
        Returns: String path to downloaded file or None if nothing downloaded
        """
        # Step 1: Load history of what we've already downloaded from etl/logs/
        fetched_log = self.load_fetched_files_log()
        # Use IST time for consistency
        current_date = datetime.now(self.ist)
        
        # Step 2: Connect to FTP server (anonymous login)
        ftp = ftplib.FTP(self.base_url)
        ftp.login()
        
        try:
            # Step 3: Try current month first
            directory = self.get_directory_path(current_date)
            
            try:
                # Navigate to the current month directory on FTP server
                ftp.cwd(directory)
                
                # Get list of all files in this directory
                files = ftp.nlst()
                
                # Step 4: Find the second latest file from current month
                second_latest_file = self.get_second_latest_file(files)
                
                # If current month doesn't have 2nd latest, try previous month
                if not second_latest_file:
                    # Try previous month only if current month fails
                    prev_directory = self.get_directory_path(current_date - timedelta(days=30))
                    ftp.cwd(prev_directory)
                    files = ftp.nlst()
                    second_latest_file = self.get_second_latest_file(files)
                    directory = prev_directory  # Update directory for logging
            
                if not second_latest_file:
                    return None  # No suitable file found
                
                # Step 5: Create unique identifier for this file (directory + filename)
                file_identifier = f"{directory}{second_latest_file}"
                
                # Check if we've already downloaded this file before
                if file_identifier in fetched_log:
                    return None  # Skip this file, already downloaded
                
                # Step 6: Download the file
                # Create local file path (keeps original filename)
                local_filepath = self.raw_data_dir / second_latest_file
                
                # Download file in binary mode and save to local path
                with open(local_filepath, 'wb') as local_file:
                    ftp.retrbinary(f'RETR {second_latest_file}', local_file.write)
                
                # Step 7: Update our log in etl/logs/ to remember we downloaded this file
                fetched_log.append(file_identifier)
                self.save_fetched_files_log(fetched_log)
                
                # Step 8: Return the path where file was saved
                return str(local_filepath)
                
            except Exception as e:
                return None
                
        finally:
            # Always close FTP connection, even if errors occur
            ftp.quit()
        
        # Return None if no file was downloaded
        return None

    def scheduled_fetch_job(self):
        """
        Wrapper method for scheduled execution with error handling and logging.
        
        Flow: 
        1. Log start time in IST
        2. Execute fetch_second_latest_data()
        3. Log results (success/failure)
        4. Handle any exceptions gracefully
        """
        try:
            # Get current IST time for logging
            current_time = datetime.now(self.ist)
            self.logger.info(f"Starting scheduled fetch job at {current_time.strftime('%Y-%m-%d %H:%M:%S IST')}")
            
            # Execute the main fetch operation
            result = self.fetch_second_latest_data()
            
            if result:
                self.logger.info(f"Successfully downloaded file: {result}")
            else:
                self.logger.info("No new file to download (already up to date or no suitable file found)")
                
        except Exception as e:
            self.logger.error(f"Error during scheduled fetch: {str(e)}")

    def start_scheduler(self):
        """
        Start the scheduler to run fetch job daily at 11 AM IST.
        
        Optimizations:
        1. Runs in separate thread to avoid blocking
        2. Uses IST timezone for accurate scheduling
        3. Includes graceful shutdown handling
        4. Comprehensive logging for monitoring
        """
        if self.running:
            self.logger.warning("Scheduler is already running")
            return
            
        self.running = True
        
        # Schedule the job for 11:00 AM IST daily
        schedule.every().day.at("11:00").do(self.scheduled_fetch_job)
        
        self.logger.info("Scheduler started - will run daily at 11:00 AM IST")
        self.logger.info("Press Ctrl+C to stop the scheduler")
        
        # Run scheduler in separate thread
        def run_scheduler():
            while self.running:
                try:
                    schedule.run_pending()
                    time.sleep(60)  # Check every minute for pending jobs
                except Exception as e:
                    self.logger.error(f"Scheduler error: {str(e)}")
                    
        self.scheduler_thread = threading.Thread(target=run_scheduler, daemon=True)
        self.scheduler_thread.start()

    def stop_scheduler(self):
        """
        Stop the scheduler gracefully.
        """
        if not self.running:
            return
            
        self.running = False
        schedule.clear()  # Clear all scheduled jobs
        
        if self.scheduler_thread and self.scheduler_thread.is_alive():
            self.scheduler_thread.join(timeout=5)  # Wait up to 5 seconds
            
        self.logger.info("Scheduler stopped")

    def run_scheduler_blocking(self):
        """
        Run scheduler in blocking mode (keeps the main thread alive).
        Includes signal handling for graceful shutdown.
        """
        # Setup signal handlers for graceful shutdown
        def signal_handler(signum, frame):
            self.logger.info("Received interrupt signal, stopping scheduler...")
            self.stop_scheduler()
            sys.exit(0)
            
        signal.signal(signal.SIGINT, signal_handler)
        signal.signal(signal.SIGTERM, signal_handler)
        
        # Start the scheduler
        self.start_scheduler()
        
        # Keep main thread alive
        try:
            while self.running:
                time.sleep(1)
        except KeyboardInterrupt:
            self.stop_scheduler()

# Entry point - runs when script is executed directly
if __name__ == "__main__":
    """
    Enhanced script execution with scheduler options:
    
    Usage modes:
    1. One-time fetch: python fetch_ftp.py
    2. Start scheduler: python fetch_ftp.py --scheduler
    
    The scheduler will:
    - Run daily at 11:00 AM IST
    - Log all activities to etl/logs/scheduler.log
    - Handle interruptions gracefully (Ctrl+C)
    - Continue running until manually stopped
    """
    import argparse
    
    parser = argparse.ArgumentParser(description='ARGO FTP Fetcher with Scheduler')
    parser.add_argument('--scheduler', action='store_true', 
                       help='Run in scheduler mode (daily at 11 AM IST)')
    parser.add_argument('--test-run', action='store_true',
                       help='Run the fetch job once immediately for testing')
    
    args = parser.parse_args()
    
    fetcher = ArgoFTPFetcher()
    
    if args.scheduler:
        # Run in scheduler mode
        print("Starting ARGO FTP Fetcher Scheduler...")
        print("Scheduled to run daily at 11:00 AM IST")
        print("Press Ctrl+C to stop")
        fetcher.run_scheduler_blocking()
    elif args.test_run:
        # Test the scheduled job immediately
        print("Running test fetch...")
        fetcher.scheduled_fetch_job()
    else:
        # One-time execution
        result = fetcher.fetch_second_latest_data()
        if result:
            print(f"Downloaded: {result}")
        else:
            print("No new file to download")
