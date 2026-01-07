import { useEffect, useState, useRef, Suspense, useCallback } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, useTexture } from "@react-three/drei";
import gsap from "gsap";
import { Typewriter } from "react-simple-typewriter";

// 3D Earth as a sphere with a texture
function Earth() {
  const meshRef = useRef();
  const [colorMap] = useTexture([
    "https://threejs.org/examples/textures/planets/earth_atmos_2048.jpg",
  ]);

  useFrame((state, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += delta * 0.35;
      meshRef.current.position.y =
        Math.sin(state.clock.elapsedTime * 0.4) * 0.05;
    }
  });

  return (
    <mesh ref={meshRef} scale={[1, 1, 1]}>
      <sphereGeometry args={[1, 64, 64]} />
      <meshStandardMaterial
        map={colorMap}
        metalness={0.2}
        roughness={0.7}
        emissive="#1b3a6b"
        emissiveIntensity={0.08}
      />
    </mesh>
  );
}

function SplashScreen({ onFinish, darkMode }) {
  const [showTypewriter, setShowTypewriter] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const containerRef = useRef(null);
  const touchStartY = useRef(0);

  useEffect(() => {
    if (!containerRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from(".splash-globe", {
        y: 40,
        opacity: 0,
        duration: 1.2,
        ease: "power3.out",
      });
      gsap.from(".splash-headline", {
        y: 20,
        opacity: 0,
        duration: 1,
        delay: 0.4,
        ease: "power3.out",
      });
      gsap.from(".splash-badge", { opacity: 0, duration: 0.8, delay: 0.6 });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  useEffect(() => {
    const typewriterTimer = setTimeout(() => {
      setShowTypewriter(true);
    }, 1500);

    return () => {
      clearTimeout(typewriterTimer);
    };
  }, []);

  const triggerExit = useCallback(() => {
    if (isTransitioning) return;
    setIsTransitioning(true);
    if (containerRef.current) {
      gsap.to(containerRef.current, {
        y: "-100%",
        opacity: 0,
        duration: 0.9,
        ease: "power3.inOut",
        onComplete: () => {
          if (onFinish) onFinish();
        },
      });
    } else if (onFinish) {
      onFinish();
    }
  }, [isTransitioning, onFinish]);

  useEffect(() => {
    const handleWheel = (event) => {
      if (event.deltaY > 30) {
        triggerExit();
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Enter" || event.key === " ") {
        triggerExit();
      }
    };

    const handleTouchStart = (event) => {
      touchStartY.current = event.touches[0].clientY;
    };

    const handleTouchMove = (event) => {
      if (touchStartY.current - event.touches[0].clientY > 80) {
        triggerExit();
      }
    };

    window.addEventListener("wheel", handleWheel, { passive: true });
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("touchstart", handleTouchStart, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: true });

    return () => {
      window.removeEventListener("wheel", handleWheel);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchmove", handleTouchMove);
    };
  }, [triggerExit]);

  return (
    <div
      ref={containerRef}
      className="flex flex-col items-center justify-center h-full w-full text-center px-4 overflow-hidden relative"
      style={{
        position: "fixed",
        inset: 0,
        background: darkMode
          ? "radial-gradient(120% 120% at 50% 0%, #0b1f3a 0%, #020409 60%, #000000 100%)"
          : "radial-gradient(120% 120% at 50% 0%, #f0f5ff 0%, #c6d6ff 60%, #8fb0ff 100%)",
        color: darkMode ? "var(--text-primary)" : "var(--text-secondary)",
        transition: "background-color 0.3s, color 0.3s",
        fontFamily: "'Fira Sans', sans-serif",
      }}
    >
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at 30% 30%, rgba(255,255,255,0.08), transparent 55%)",
        }}
      />
      <div className="splash-badge absolute top-6 right-6">
        <div
          className="rounded-lg px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] flex items-center gap-2 shadow-lg"
          style={{
            backgroundColor: darkMode
              ? "rgba(15, 23, 42, 0.7)"
              : "rgba(255, 255, 255, 0.7)",
            backdropFilter: "blur(12px)",
            color: darkMode ? "#f8fafc" : "#0f172a",
            fontFamily: "'Fira Code', monospace",
          }}
        >
          <span style={{ opacity: 0.7 }}>Team</span>
          <Typewriter
            words={["INS_VIKRANT"]}
            loop={0}
            cursor
            cursorStyle="_"
            typeSpeed={140}
            delaySpeed={1000}
          />
        </div>
      </div>
      {/* 3D Globe */}
      <div
        className="splash-globe"
        style={{
          width: "320px",
          height: "320px",
          margin: "0 auto",
          aspectRatio: "1 / 1",
        }}
      >
        <Canvas camera={{ position: [0, 0, 6.5], fov: 24 }}>
          <ambientLight intensity={0.9} />
          <directionalLight position={[5, 5, 5]} intensity={2} />
          <pointLight position={[-4, -3, 2]} intensity={1.2} color="#4fd1c5" />
          <Suspense fallback={null}>
            <Earth />
          </Suspense>
        </Canvas>
      </div>
      {/* Text section */}
      <div
        className="splash-headline mt-4 text-3xl sm:text-4xl font-bold"
        style={{ fontFamily: "'Fira Sans', sans-serif" }}
      >
        {!showTypewriter ? (
          <p>Welcome to FloatChat</p>
        ) : (
          <Typewriter
            words={["Aapka Jal Saathi"]}
            loop={1}
            cursor
            cursorStyle="|"
            typeSpeed={80}
            deleteSpeed={50}
            delaySpeed={1000}
          />
        )}
      </div>
      <p
        className="mt-3 text-base sm:text-lg max-w-md"
        style={{
          color: darkMode
            ? "rgba(226, 232, 240, 0.86)"
            : "rgba(15, 23, 42, 0.82)",
          fontFamily: "'Fira Sans', sans-serif",
        }}
      >
        Discover water insights, real-time alerts tailored to your region.
      </p>
    </div>
  );
}

export default SplashScreen;
