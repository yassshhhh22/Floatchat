import netCDF4 as nc
import numpy as np
import json
import os
import traceback
from datetime import datetime, timedelta

def extract_netcdf_to_schema_json(nc_file_path, output_json):
    try:
        dataset = nc.Dataset(nc_file_path, 'r')
        
        print(f"Processing NetCDF file: {nc_file_path}")
        
        n_prof = len(dataset.dimensions['N_PROF'])
        n_levels = len(dataset.dimensions['N_LEVELS'])
        
        # Extract metadata arrays
        platform_numbers = [s.tobytes().decode('utf-8').strip() for s in dataset.variables['PLATFORM_NUMBER'][:]]
        project_names = [s.tobytes().decode('utf-8').strip() for s in dataset.variables['PROJECT_NAME'][:]]
        pi_names = [s.tobytes().decode('utf-8').strip() for s in dataset.variables['PI_NAME'][:]]
        platform_types = [s.tobytes().decode('utf-8').strip() for s in dataset.variables['PLATFORM_TYPE'][:]]
        float_serial_nos = [s.tobytes().decode('utf-8').strip() for s in dataset.variables['FLOAT_SERIAL_NO'][:]]
        wmo_inst_types = [s.tobytes().decode('utf-8').strip() for s in dataset.variables['WMO_INST_TYPE'][:]]
        
        cycle_numbers = dataset.variables['CYCLE_NUMBER'][:]
        directions = [s.tobytes().decode('utf-8').strip() for s in dataset.variables['DIRECTION'][:]]
        config_mission_numbers = dataset.variables['CONFIG_MISSION_NUMBER'][:]
        juld_values = dataset.variables['JULD'][:]
        latitudes = dataset.variables['LATITUDE'][:]
        longitudes = dataset.variables['LONGITUDE'][:]
        position_qc_values = [s.tobytes().decode('utf-8').strip() for s in dataset.variables['POSITION_QC'][:]]
        
        # Measurement variables
        temp_var = dataset.variables['TEMP_ADJUSTED']
        pres_var = dataset.variables['PRES_ADJUSTED'] 
        psal_var = dataset.variables['PSAL_ADJUSTED']
        
        # QC variables
        temp_qc_var = dataset.variables['TEMP_ADJUSTED_QC']
        pres_qc_var = dataset.variables['PRES_ADJUSTED_QC']
        psal_qc_var = dataset.variables['PSAL_ADJUSTED_QC']
        
        # Get fill values
        temp_fill = temp_var._FillValue
        pres_fill = pres_var._FillValue
        psal_fill = psal_var._FillValue
        
        def extract_valid_array(var, prof_idx, fill_value):
            """Extract valid measurements as arrays - keep original indices"""
            profile_data = var[prof_idx, :]
            valid_values = []
            
            for i, val in enumerate(profile_data):
                # Skip if masked, fill value, or NaN
                if (np.ma.is_masked(profile_data) and profile_data.mask[i]) or \
                   val == fill_value or np.isnan(val):
                    continue
                valid_values.append(float(val))
            
            return valid_values if valid_values else None
        
        def extract_valid_qc_array(var, prof_idx):
            """Extract valid QC flags"""
            profile_data = var[prof_idx, :]
            valid_qc = []
            
            for i, val in enumerate(profile_data):
                if np.ma.is_masked(profile_data) and profile_data.mask[i]:
                    continue
                qc_char = val.tobytes().decode('utf-8').strip() if hasattr(val, 'tobytes') else str(val).strip()
                if qc_char and qc_char != ' ':
                    valid_qc.append(qc_char)
            
            return valid_qc if valid_qc else None
        
        # Collect data
        floats_dict = {}
        combined_data = []  # Profiles with their measurements
        
        profiles_with_data = 0
        
        for prof_idx in range(n_prof):
            platform_number = platform_numbers[prof_idx]
            
            # Extract measurements
            temp_array = extract_valid_array(temp_var, prof_idx, temp_fill)
            pres_array = extract_valid_array(pres_var, prof_idx, pres_fill)
            psal_array = extract_valid_array(psal_var, prof_idx, psal_fill)
            
            # Skip profiles with no valid measurements
            if not (temp_array or pres_array or psal_array):
                continue
                
            profiles_with_data += 1
            
            # Extract QC arrays
            temp_qc_array = extract_valid_qc_array(temp_qc_var, prof_idx)
            pres_qc_array = extract_valid_qc_array(pres_qc_var, prof_idx)
            psal_qc_array = extract_valid_qc_array(psal_qc_var, prof_idx)
            
            # Add unique float data
            if platform_number not in floats_dict:
                floats_dict[platform_number] = {
                    "platform_number": platform_number,
                    "project_name": project_names[prof_idx],
                    "pi_name": pi_names[prof_idx],
                    "platform_type": platform_types[prof_idx],
                    "float_serial_no": float_serial_nos[prof_idx],
                    "wmo_inst_type": wmo_inst_types[prof_idx]
                }
            
            # Convert Julian date
            juld = juld_values[prof_idx]
            timestamp = None
            if not np.ma.is_masked(juld) and juld > 0:
                try:
                    base_date = datetime(1950, 1, 1)
                    timestamp = (base_date + timedelta(days=float(juld))).isoformat()
                except:
                    pass
            
            # Create combined profile + measurements data
            profile_data = {
                "platform_number": platform_number,
                "cycle_number": int(cycle_numbers[prof_idx]),
                "direction": directions[prof_idx],
                "config_mission_number": int(config_mission_numbers[prof_idx]),
                "position_qc": position_qc_values[prof_idx],
                "measurements": {}
            }
            
            # Add optional fields only if they have valid values
            if timestamp:
                profile_data["juld"] = timestamp
            if not np.ma.is_masked(latitudes[prof_idx]):
                profile_data["latitude"] = float(latitudes[prof_idx])
            if not np.ma.is_masked(longitudes[prof_idx]):
                profile_data["longitude"] = float(longitudes[prof_idx])
            
            # Add measurement arrays only if they exist
            if pres_array:
                profile_data["measurements"]["pres_adjusted"] = pres_array
            if temp_array:
                profile_data["measurements"]["temp_adjusted"] = temp_array
            if psal_array:
                profile_data["measurements"]["psal_adjusted"] = psal_array
            if pres_qc_array:
                profile_data["measurements"]["pres_qc"] = pres_qc_array
            if temp_qc_array:
                profile_data["measurements"]["temp_qc"] = temp_qc_array
            if psal_qc_array:
                profile_data["measurements"]["psal_qc"] = psal_qc_array
            
            combined_data.append(profile_data)
        
        dataset.close()
        
        # Build final result
        result = {
            "metadata": {
                "filename": os.path.basename(nc_file_path),
                "total_profiles_with_data": profiles_with_data,
                "total_floats": len(floats_dict),
                "extraction_date": datetime.now().isoformat()
            },
            "floats": list(floats_dict.values()),
            "profiles_with_measurements": combined_data
        }
        
        # Write JSON
        with open(output_json, 'w', encoding='utf-8') as f:
            json.dump(result, f, indent=2, ensure_ascii=False)
        
        print(f"SUCCESS! Processed {profiles_with_data} profiles with valid data")
        print(f"Floats: {len(floats_dict)}")
        print(f"Profiles with measurements: {len(combined_data)}")
        print(f"JSON saved to: {output_json}")
        
        return result
        
    except Exception as e:
        print(f"ERROR: {e}")
        traceback.print_exc()
        return None

if __name__ == "__main__":
    nc_file = "../data/raw/20250924_prof.nc"
    output_json = "argo_database_ready.json"
    
    extract_netcdf_to_schema_json(nc_file, output_json)