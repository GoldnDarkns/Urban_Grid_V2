import React, { useState, useMemo, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate, Link } from "react-router-dom";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useAuth, USER_ROLES } from "../context/AuthContext";

// ============================================================
// FACE-REACTIVE PARTICLE SYSTEM WITH SATURN SHAPE
// ============================================================

const PARTICLE_COUNT = 18000;
const WORLD_SIZE = 1.35;

// Global state for particles
let targetNDC = { x: 0, y: 0 };
let smoothNDC = { x: 0, y: 0 };
let faceFound = false;
let faceConfidence = 0;

// Helper functions
function randn() {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

function generatePositions() {
  const positions = new Float32Array(PARTICLE_COUNT * 3);
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const r = Math.random() * WORLD_SIZE;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    positions[i * 3 + 0] = r * Math.sin(ph) * Math.cos(th);
    positions[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th);
    positions[i * 3 + 2] = (Math.random() * 2 - 1) * 0.65;
  }
  return positions;
}

function generateSaturnPositions() {
  const home = new Float32Array(PARTICLE_COUNT * 3);
  
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    let x = 0, y = 0, z = 0;
    const inRing = Math.random() < 0.55;
    
    if (inRing) {
      const ringAngle = Math.random() * Math.PI * 2;
      const innerRadius = 0.45;
      const outerRadius = 0.75;
      const ringRadius = innerRadius + Math.random() * (outerRadius - innerRadius);
      
      x = Math.cos(ringAngle) * ringRadius;
      y = Math.sin(ringAngle) * ringRadius * 0.3;
      z = Math.sin(ringAngle) * ringRadius * 0.15;
      
      x += randn() * 0.02;
      y += randn() * 0.015;
      z += randn() * 0.008;
      
      const distFromCenter = Math.sqrt(x*x + y*y*9 + z*z*36);
      if (distFromCenter > 0.52 && distFromCenter < 0.56) {
        const pushDir = distFromCenter < 0.54 ? -1 : 1;
        const push = 0.04;
        x *= 1 + pushDir * push / distFromCenter;
        y *= 1 + pushDir * push / distFromCenter;
      }
    } else {
      const u = Math.random();
      const v = Math.random();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      const r = 0.28 + Math.random() * 0.05;
      
      x = r * Math.sin(phi) * Math.cos(theta);
      y = r * Math.sin(phi) * Math.sin(theta) * 0.95;
      z = r * Math.cos(phi) * 0.9;
      
      x += randn() * 0.012;
      y += randn() * 0.012;
      z += randn() * 0.012;
    }
    
    home[i * 3 + 0] = x;
    home[i * 3 + 1] = y;
    home[i * 3 + 2] = z;
  }
  
  return home;
}

function hslToRgb(h, s, l) {
  let r, g, b;
  if (s === 0) {
    r = g = b = l;
  } else {
    const hue2rgb = (p, q, t) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1/6) return p + (q - p) * 6 * t;
      if (t < 1/2) return q;
      if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
      return p;
    };
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1/3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1/3);
  }
  return { r, g, b };
}

// Particle System Component
function FaceReactiveParticles() {
  const meshRef = useRef(null);
  
  const positions = useMemo(() => generatePositions(), []);
  const velocities = useMemo(() => new Float32Array(PARTICLE_COUNT * 3), []);
  const homePositions = useRef(generateSaturnPositions());
  
  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, [positions]);

  const uniforms = useMemo(() => ({
    uColor: { value: new THREE.Color(0xffd166) },
    uSize: { value: 5.5 * Math.min(window.devicePixelRatio || 1, 2) },
    uGlow: { value: 1.2 },
    uTime: { value: 0.0 },
    uPulseRadius: { value: 0.0 },
    uPulseIntensity: { value: 1.0 }
  }), []);

  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms,
      vertexShader: `
        uniform float uSize;
        uniform float uTime;
        uniform float uPulseRadius;
        uniform float uPulseIntensity;
        varying float vAlpha;
        varying float vDist;
        varying float vPulse;

        void main(){
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          float dist = length(mv.xyz);
          vDist = dist;
          
          float basePulse = 0.9 + 0.1 * sin(uTime * 1.2 + position.x * 4.0 + position.y * 3.0 + position.z * 2.0);
          
          float distFromCenter = length(position.xy);
          float pulseWave = 1.0 - smoothstep(uPulseRadius - 0.15, uPulseRadius + 0.05, distFromCenter);
          pulseWave *= smoothstep(uPulseRadius - 0.4, uPulseRadius - 0.1, distFromCenter);
          vPulse = pulseWave * uPulseIntensity;
          
          float sizeMult = 1.0 + vPulse * 0.5;
          
          gl_PointSize = uSize * basePulse * sizeMult * (1.2 / max(0.3, dist));
          gl_Position = projectionMatrix * mv;
          vAlpha = 1.0 / (1.0 + dist * dist * 0.2);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uGlow;
        varying float vAlpha;
        varying float vDist;
        varying float vPulse;

        void main(){
          vec2 p = gl_PointCoord * 2.0 - 1.0;
          float r2 = dot(p, p);
          float core = exp(-r2 * 2.5) * 1.2;
          float halo = exp(-r2 * 0.8) * 0.6;
          
          float pulseGlow = 1.0 + vPulse * 1.5;
          
          float a = (core + halo) * vAlpha * uGlow * pulseGlow;
          a = max(a, 0.15 * vAlpha);
          
          vec3 finalColor = mix(uColor, vec3(1.0), vPulse * 0.3);
          
          gl_FragColor = vec4(finalColor * 1.1, a);
        }
      `
    });
  }, [uniforms]);

  useFrame(({ clock, camera }) => {
    if (!meshRef.current) return;
    
    const t = clock.getElapsedTime();
    uniforms.uTime.value = t;

    const alpha = 0.15;
    smoothNDC.x += (targetNDC.x - smoothNDC.x) * alpha;
    smoothNDC.y += (targetNDC.y - smoothNDC.y) * alpha;

    const worldTargetX = smoothNDC.x * 0.75;
    const worldTargetY = smoothNDC.y * 0.50;
    
    const targetConfidence = faceFound ? 1.0 : 0.0;
    const transitionSpeed = faceFound ? 0.003 : 0.005;
    faceConfidence += (targetConfidence - faceConfidence) * transitionSpeed;
    faceConfidence = Math.max(0, Math.min(1, faceConfidence));
    
    const roamingMode = faceConfidence < 0.1;
    
    const attractionStrength = faceConfidence * 0.35;
    const morphStrength = faceConfidence * 0.45;
    const turbulence = 0.8 - (faceConfidence * 0.65);

    const positionArray = geometry.attributes.position.array;
    
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const idx = i * 3;
      let px = positionArray[idx + 0];
      let py = positionArray[idx + 1];
      let pz = positionArray[idx + 2];
      let vx = velocities[idx + 0];
      let vy = velocities[idx + 1];
      let vz = velocities[idx + 2];

      let ax = 0, ay = 0, az = 0;

      const roamingFactor = 1.0 - faceConfidence;
      const seed = i * 0.1;
      const dist = Math.sqrt(px * px + py * py + pz * pz);
      const repulsion = dist > 0.1 ? 0.0015 : 0;
      ax += (px / Math.max(0.1, dist)) * repulsion * roamingFactor;
      ay += (py / Math.max(0.1, dist)) * repulsion * roamingFactor;
      az += (pz / Math.max(0.1, dist)) * repulsion * roamingFactor;
      ax += Math.sin(t * 0.3 + py * 4 + seed) * 0.0018 * roamingFactor;
      ay += Math.cos(t * 0.35 + px * 3 + seed) * 0.0018 * roamingFactor;
      az += Math.sin(t * 0.25 + pz * 5 + seed) * 0.0015 * roamingFactor;

      if (faceConfidence > 0.05) {
        ax += (worldTargetX - px) * (0.002 * attractionStrength);
        ay += (worldTargetY - py) * (0.002 * attractionStrength);
        az += (0 - pz) * (0.001 * attractionStrength);
        
        let targetX = homePositions.current[idx + 0];
        let targetY = homePositions.current[idx + 1];
        let targetZ = homePositions.current[idx + 2];
        
        targetX += worldTargetX * 0.3;
        targetY += worldTargetY * 0.3;
        
        ax += (targetX - px) * (0.0012 * morphStrength);
        ay += (targetY - py) * (0.0012 * morphStrength);
        az += (targetZ - pz) * (0.0012 * morphStrength);
      }

      const nx = (Math.random() - 0.5) * 0.003 * turbulence;
      const ny = (Math.random() - 0.5) * 0.003 * turbulence;
      const nz = (Math.random() - 0.5) * 0.0025 * turbulence;

      vx = (vx + ax + nx) * 0.982;
      vy = (vy + ay + ny) * 0.982;
      vz = (vz + az + nz) * 0.982;

      px += vx;
      py += vy;
      pz += vz;

      const r = Math.sqrt(px * px + py * py + pz * pz);
      const maxR = WORLD_SIZE * 1.3;
      if (r > maxR) {
        const s = maxR / r;
        px *= s; py *= s; pz *= s;
        vx *= 0.5; vy *= 0.5; vz *= 0.5;
      }

      positionArray[idx + 0] = px;
      positionArray[idx + 1] = py;
      positionArray[idx + 2] = pz;
      velocities[idx + 0] = vx;
      velocities[idx + 1] = vy;
      velocities[idx + 2] = vz;
    }

    geometry.attributes.position.needsUpdate = true;

    // Heartbeat pulse effect
    const pulseTime = t % 2.0;
    let pulseRadius = 0;
    let pulseIntensity = 0;
    
    if (!roamingMode) {
      if (pulseTime < 0.3) {
        pulseRadius = pulseTime * 4.0;
        pulseIntensity = 1.0 - pulseTime * 2.5;
      } else if (pulseTime > 0.4 && pulseTime < 0.65) {
        pulseRadius = (pulseTime - 0.4) * 3.5;
        pulseIntensity = 0.7 * (1.0 - (pulseTime - 0.4) * 3.0);
      }
    }
    
    uniforms.uPulseRadius.value = pulseRadius;
    uniforms.uPulseIntensity.value = Math.max(0, pulseIntensity);

    // Dynamic color
    let hue = 35;
    let saturation = 0.85;
    
    if (roamingMode) {
      hue = (t * 25) % 360;
      saturation = 0.7;
    } else {
      hue += Math.sin(t * 0.5) * 15;
      if (pulseIntensity > 0) {
        hue = hue + (45 - hue) * pulseIntensity * 0.3;
      }
    }
    
    const c = hslToRgb(hue / 360, saturation, 0.6);
    uniforms.uColor.value.setRGB(c.r, c.g, c.b);

    camera.position.x = Math.sin(t * 0.12) * 0.04;
    camera.position.y = Math.cos(t * 0.10) * 0.03;
    camera.lookAt(0, 0, 0);
  });

  return <points ref={meshRef} geometry={geometry} material={material} />;
}

// ============================================================
// EUCLIDEAN DISTANCE FOR FACE COMPARISON
// ============================================================

function euclideanDistance(a, b) {
  return Math.sqrt(a.reduce((sum, val, i) => sum + Math.pow(val - b[i], 2), 0));
}

// ============================================================
// MAIN LOGIN PAGE COMPONENT
// ============================================================

export default function LoginPage() {
  const navigate = useNavigate();
  const { registerFace, verifyFace, manualLogin, isAuthenticated, getDefaultPage } = useAuth();
  
  const [authMode, setAuthMode] = useState('face'); // 'face', 'manual', 'register'
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [faceState, setFaceState] = useState({
    status: 'loading',
    message: 'Initializing camera...'
  });
  const [currentShape, setCurrentShape] = useState('saturn');
  
  // Manual login state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  
  // Registration state
  const [regName, setRegName] = useState("");
  const [regRole, setRegRole] = useState("civilian");
  const [isCapturingFace, setIsCapturingFace] = useState(false);
  
  // Success state
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loggedInUser, setLoggedInUser] = useState("");
  const [userRole, setUserRole] = useState("");
  const [isPending, setIsPending] = useState(false);
  const isLoggedInRef = useRef(false);
  
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const faceApiLoaded = useRef(false);
  const scanningInterval = useRef(null);

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      navigate(getDefaultPage());
    }
  }, [isAuthenticated, navigate, getDefaultPage]);

  // Update shape display
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentShape(faceFound ? 'saturn' : 'dispersed');
    }, 500);
    return () => clearInterval(interval);
  }, []);

  // Load face-api.js and start camera
  useEffect(() => {
    const init = async () => {
      try {
        const faceapi = await import('@vladmandic/face-api');
        
        const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model';
        
        setFaceState({ status: 'loading', message: 'Loading AI models...' });
        
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
          faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
          faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
        ]);
        
        console.log('Face-api models loaded successfully');
        
        window.faceapi = faceapi;
        faceApiLoaded.current = true;
        
        setFaceState({ status: 'loading', message: 'Starting camera...' });
        
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: 640, height: 480 }
        });
        
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          
          await new Promise((resolve) => {
            if (videoRef.current) {
              videoRef.current.onloadedmetadata = () => {
                console.log('Video ready:', videoRef.current?.videoWidth, 'x', videoRef.current?.videoHeight);
                resolve();
              };
            }
          });
          
          try {
            await videoRef.current.play();
          } catch (playError) {
            if (playError.name !== 'AbortError') {
              throw playError;
            }
          }
          
          await new Promise(r => setTimeout(r, 500));
          
          console.log('Starting face scanning');
          startFaceScanning();
        }
      } catch (error) {
        console.error('Init error:', error);
        if (error.name === 'AbortError') return;
        setFaceState({ 
          status: 'error', 
          message: error.name === 'NotAllowedError' 
            ? 'Camera access denied. Please allow camera access.'
            : 'Failed to initialize. Try manual login.'
        });
      }
    };
    
    init();
    
    return () => {
      if (scanningInterval.current) clearInterval(scanningInterval.current);
      if (videoRef.current?.srcObject) {
        videoRef.current.srcObject.getTracks().forEach(t => t.stop());
      }
    };
  }, []);

  const startFaceScanning = () => {
    if (scanningInterval.current) clearInterval(scanningInterval.current);
    
    setFaceState({ status: 'scanning', message: 'Looking for your face...' });
    
    scanningInterval.current = setInterval(async () => {
      if (!videoRef.current || !faceApiLoaded.current || !window.faceapi) {
        return;
      }
      
      try {
        // If already logged in, just track face for particles
        if (isLoggedInRef.current) {
          const simpleDetection = await window.faceapi
            .detectSingleFace(videoRef.current, new window.faceapi.TinyFaceDetectorOptions({ 
              inputSize: 224, 
              scoreThreshold: 0.3 
            }));
          
          if (simpleDetection) {
            faceFound = true;
            const box = simpleDetection.box;
            const centerX = (box.x + box.width / 2) / videoRef.current.videoWidth;
            const centerY = (box.y + box.height / 2) / videoRef.current.videoHeight;
            targetNDC.x = (0.5 - centerX) * 2;
            targetNDC.y = (centerY - 0.5) * 2;
          } else {
            faceFound = false;
            targetNDC.x *= 0.95;
            targetNDC.y *= 0.95;
          }
          return;
        }
        
        const detection = await window.faceapi
          .detectSingleFace(videoRef.current, new window.faceapi.TinyFaceDetectorOptions({ 
            inputSize: 320, 
            scoreThreshold: 0.3 
          }))
          .withFaceLandmarks()
          .withFaceDescriptor();
        
        if (detection) {
          faceFound = true;
          
          const box = detection.detection.box;
          const centerX = (box.x + box.width / 2) / videoRef.current.videoWidth;
          const centerY = (box.y + box.height / 2) / videoRef.current.videoHeight;
          targetNDC.x = (0.5 - centerX) * 2;
          targetNDC.y = (centerY - 0.5) * 2;
          
          // Try to verify face with backend
          const result = await verifyFace(detection.descriptor);
          
          if (result.success) {
            const confidence = Math.round((1 - 0.5) * 100);
            setFaceState({
              status: 'recognized',
              message: `Welcome back, ${result.user.name}!`,
              recognizedUser: result.user,
              confidence
            });
            
            setTimeout(() => {
              setLoggedInUser(result.user.name);
              setUserRole(result.user.role);
              setIsLoggedIn(true);
              isLoggedInRef.current = true;
            }, 1500);
          } else if (result.isPending) {
            setFaceState({ 
              status: 'not_recognized', 
              message: 'Account pending approval. Please wait for admin.' 
            });
            setIsPending(true);
          } else {
            setFaceState({ 
              status: 'not_recognized', 
              message: 'Face not recognized. Register or try manual login.' 
            });
          }
        } else {
          faceFound = false;
          targetNDC.x *= 0.95;
          targetNDC.y *= 0.95;
          setFaceState({ status: 'scanning', message: 'Looking for your face...' });
        }
      } catch (error) {
        console.error('Scan error:', error);
      }
    }, 300);
  };

  const handleRegisterFace = async () => {
    if (!regName) return;
    
    setIsCapturingFace(true);
    setFaceState({ status: 'registering', message: 'Hold still, capturing your face...' });
    
    if (scanningInterval.current) clearInterval(scanningInterval.current);
    
    try {
      const descriptors = [];
      
      for (let i = 0; i < 5; i++) {
        await new Promise(r => setTimeout(r, 400));
        
        if (!videoRef.current || !window.faceapi) continue;
        
        const detection = await window.faceapi
          .detectSingleFace(videoRef.current, new window.faceapi.TinyFaceDetectorOptions({ 
            inputSize: 320, 
            scoreThreshold: 0.3 
          }))
          .withFaceLandmarks()
          .withFaceDescriptor();
        
        if (detection) {
          descriptors.push(detection.descriptor);
          setFaceState({ 
            status: 'registering', 
            message: `Capturing your face... ${i + 1}/5` 
          });
        }
      }
      
      if (descriptors.length < 3) {
        setFaceState({ 
          status: 'error', 
          message: 'Could not capture face. Make sure your face is visible.' 
        });
        setIsCapturingFace(false);
        startFaceScanning();
        return;
      }
      
      // Average the descriptors
      const avgDescriptor = new Array(128).fill(0);
      for (const desc of descriptors) {
        for (let i = 0; i < 128; i++) {
          avgDescriptor[i] += desc[i] / descriptors.length;
        }
      }
      
      // Register with backend
      const result = await registerFace(regName, avgDescriptor, '');
      
      if (result.success) {
        if (result.isPending) {
          setFaceState({ 
            status: 'not_recognized', 
            message: `Registered! Awaiting admin approval.`
          });
          setIsPending(true);
        } else {
          setFaceState({ 
            status: 'recognized', 
            message: `Welcome, ${regName}!`,
            confidence: 100
          });
          
          setTimeout(() => {
            setLoggedInUser(regName);
            setUserRole(result.user.role);
            setIsLoggedIn(true);
            isLoggedInRef.current = true;
          }, 1500);
        }
      } else {
        setFaceState({ 
          status: 'error', 
          message: result.error || 'Registration failed. Try again.' 
        });
      }
    } catch (error) {
      console.error('Registration error:', error);
      setFaceState({ 
        status: 'error', 
        message: 'Registration failed. Try again.' 
      });
    }
    
    setIsCapturingFace(false);
    startFaceScanning();
  };

  const handleContinueToDashboard = () => {
    navigate(getDefaultPage());
  };

  const statusColors = {
    loading: 'text-yellow-400',
    scanning: 'text-blue-400',
    recognized: 'text-green-400',
    not_recognized: 'text-orange-400',
    error: 'text-red-400',
    registering: 'text-purple-400',
  };

  const shapeIcons = {
    saturn: '🪐',
    dispersed: '✨'
  };

  return (
    <div className="login-page">
      {/* Particle Background */}
      <div className="login-particle-bg">
        <video
          ref={videoRef}
          style={{ 
            position: 'fixed', 
            right: -9999, 
            top: -9999, 
            width: 640, 
            height: 480, 
            opacity: 0,
            pointerEvents: 'none'
          }}
          playsInline
          muted
          autoPlay
        />
        <canvas ref={canvasRef} style={{ display: 'none' }} />
        
        <Canvas
          camera={{ position: [0, 0, 2.2], fov: 55 }}
          style={{ position: 'absolute', inset: 0 }}
          gl={{ antialias: true, alpha: false }}
          onCreated={({ gl }) => gl.setClearColor(0x050508, 1)}
        >
          <FaceReactiveParticles />
        </Canvas>
        
        <div className="login-overlay" />
      </div>

      {/* Status Indicator */}
      <div className="login-status-indicator">
        <div className="login-status-content">
          <div className={`login-status-dot ${faceState.status}`} />
          <span className={`login-status-text ${statusColors[faceState.status]}`}>
            {faceState.status === 'recognized' ? 'Recognized' : 
             faceState.status === 'scanning' ? 'Scanning' :
             faceState.status === 'registering' ? 'Registering' : 
             faceState.status}
          </span>
        </div>
        <div className="login-status-divider" />
        <div className="login-shape-indicator">
          <span className="login-shape-icon">{shapeIcons[currentShape] || '✨'}</span>
          <span className="login-shape-label">{currentShape === 'saturn' ? 'Saturn' : 'Dispersed'}</span>
        </div>
      </div>

      {/* Main Content */}
      <div className="login-content">
        <div className="login-form-container">
          <AnimatePresence mode="wait">
            {isLoggedIn ? (
              // Success Screen
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="login-success"
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', delay: 0.2 }}
                  className="login-success-icon"
                >
                  <svg className="login-checkmark" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                  </svg>
                </motion.div>
                <div className="login-success-text">
                  <h1>Welcome, {loggedInUser}!</h1>
                  <p>Role: {USER_ROLES[userRole]?.label || userRole}</p>
                  <p className="login-success-subtext">You're now logged in</p>
                </div>
                <button onClick={handleContinueToDashboard} className="login-continue-btn">
                  Continue to Dashboard
                </button>
              </motion.div>
            ) : isPending ? (
              // Pending Approval Screen
              <motion.div
                key="pending"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="login-pending"
              >
                <div className="login-pending-icon">⏳</div>
                <h1>Pending Approval</h1>
                <p>Your account has been registered and is awaiting admin approval.</p>
                <p className="login-pending-subtext">Please check back later or contact an administrator.</p>
                <button onClick={() => { setIsPending(false); startFaceScanning(); }} className="login-back-btn">
                  Try Again
                </button>
              </motion.div>
            ) : authMode === 'face' ? (
              // Face ID Login Screen
              <motion.div
                key="face"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="login-face-mode"
              >
                <div className="login-header">
                  <h1>Urban Grid Management</h1>
                  <p>Look at the camera to sign in</p>
                </div>

                <div className="login-face-scanner">
                  <div className={`login-scanner-ring ${faceState.status}`}>
                    {faceState.status === 'scanning' && (
                      <>
                        <div className="login-scanner-ping" />
                        <div className="login-scanner-pulse" />
                      </>
                    )}
                    <div className="login-scanner-icon">
                      {faceState.status === 'recognized' ? (
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      ) : faceState.status === 'error' ? (
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                      ) : (
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 9h.008M9 9h.008M12 17c2.5 0 4-1.5 4-3H8c0 1.5 1.5 3 4 3zM3 12c0-4.97 4.03-9 9-9s9 4.03 9 9-4.03 9-9 9-9-4.03-9-9z" />
                        </svg>
                      )}
                    </div>
                  </div>
                </div>

                <p className={`login-status-message ${statusColors[faceState.status]}`}>
                  {faceState.message}
                </p>

                <div className="login-alternatives">
                  <div className="login-divider">
                    <span>or</span>
                  </div>
                  
                  <div className="login-alt-buttons">
                    <button onClick={() => setAuthMode('manual')} className="login-alt-btn">
                      Manual Login
                    </button>
                    <button onClick={() => setAuthMode('register')} className="login-alt-btn primary">
                      Register Face
                    </button>
                  </div>
                </div>
              </motion.div>
            ) : authMode === 'register' ? (
              // Registration Screen
              <motion.div
                key="register"
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -50 }}
                className="login-register-mode"
              >
                <div className="login-header">
                  <h1>Register</h1>
                  <p>Create account with Face ID</p>
                </div>

                <div className="login-register-form">
                  <p className="login-register-info">
                    Your face is your password. Just enter your name!
                  </p>
                  
                  <input
                    type="text"
                    placeholder="Enter your name"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    className="login-input"
                    required
                  />
                  
                  <button
                    onClick={handleRegisterFace}
                    disabled={!regName || isCapturingFace}
                    className={`login-register-btn ${regName && !isCapturingFace ? 'active' : ''}`}
                  >
                    {isCapturingFace ? 'Capturing Face...' : 'Register My Face'}
                  </button>
                  
                  {(faceState.status === 'registering' || faceState.status === 'error') && (
                    <p className={`login-capture-status ${faceState.status === 'error' ? 'error' : ''}`}>
                      {faceState.message}
                    </p>
                  )}
                </div>

                <button onClick={() => { setAuthMode('face'); startFaceScanning(); }} className="login-back-link">
                  ← Back to Face ID Login
                </button>
              </motion.div>
            ) : (
              // Manual Login Screen
              <motion.div
                key="manual"
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -50 }}
                className="login-manual-mode"
              >
                <div className="login-header">
                  <h1>Manual Login</h1>
                  <p>Sign in with your credentials</p>
                </div>

                <form onSubmit={async (e) => { 
                  e.preventDefault();
                  setIsSubmitting(true);
                  setLoginError("");
                  
                  const result = await manualLogin(email, password);
                  
                  if (result.success) {
                    setLoggedInUser(result.user.name);
                    setUserRole(result.user.role);
                    setIsLoggedIn(true);
                    isLoggedInRef.current = true;
                  } else {
                    setLoginError(result.error || "Invalid credentials");
                  }
                  setIsSubmitting(false);
                }} className="login-manual-form">
                  <input
                    type="text"
                    placeholder="Username or Email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="login-input"
                    required
                  />
                  <input
                    type="password"
                    placeholder="Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="login-input"
                    required
                  />
                  
                  {loginError && <p className="login-error">{loginError}</p>}
                  
                  <button type="submit" className="login-submit-btn" disabled={isSubmitting}>
                    {isSubmitting ? "Signing in..." : "Sign In"}
                  </button>
                </form>

                <div className="login-alternatives">
                  <div className="login-divider"><span>or</span></div>
                  <div className="login-alt-buttons">
                    <button onClick={() => { setAuthMode('face'); startFaceScanning(); }} className="login-alt-btn">
                      Use Face ID
                    </button>
                    <button onClick={() => setAuthMode('register')} className="login-alt-btn primary">
                      Register
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <style>{`
        .login-page {
          position: fixed;
          inset: 0;
          display: flex;
          flex-direction: column;
          min-height: 100vh;
          background: #000;
        }

        .login-particle-bg {
          position: absolute;
          inset: 0;
          z-index: 0;
        }

        .login-overlay {
          position: absolute;
          inset: 0;
          background: radial-gradient(circle at center, rgba(0,0,0,0.15) 0%, rgba(0,0,0,0.4) 100%);
        }

        .login-status-indicator {
          position: fixed;
          top: 1rem;
          right: 1rem;
          z-index: 50;
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0.5rem 1rem;
          border-radius: 9999px;
          background: rgba(0,0,0,0.6);
          backdrop-filter: blur(10px);
          border: 1px solid rgba(255,255,255,0.15);
        }

        .login-status-content {
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }

        .login-status-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
        }

        .login-status-dot.recognized { background: #4ade80; box-shadow: 0 0 10px rgba(74,222,128,0.7); }
        .login-status-dot.scanning { background: #60a5fa; box-shadow: 0 0 10px rgba(96,165,250,0.7); animation: pulse 2s infinite; }
        .login-status-dot.loading { background: #facc15; box-shadow: 0 0 10px rgba(250,204,21,0.7); }
        .login-status-dot.not_recognized { background: #fb923c; box-shadow: 0 0 10px rgba(251,146,60,0.7); }
        .login-status-dot.error { background: #f87171; box-shadow: 0 0 10px rgba(248,113,113,0.7); }
        .login-status-dot.registering { background: #c084fc; box-shadow: 0 0 10px rgba(192,132,252,0.7); animation: pulse 2s infinite; }

        .login-status-text {
          font-size: 0.75rem;
          font-weight: 500;
        }

        .login-status-divider {
          width: 1px;
          height: 16px;
          background: rgba(255,255,255,0.2);
        }

        .login-shape-indicator {
          display: flex;
          align-items: center;
          gap: 0.375rem;
        }

        .login-shape-icon { font-size: 0.875rem; }
        .login-shape-label { font-size: 0.75rem; color: rgba(255,255,255,0.6); }

        .login-content {
          position: relative;
          z-index: 10;
          display: flex;
          flex: 1;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          padding: 2rem;
        }

        .login-form-container {
          width: 100%;
          max-width: 28rem;
        }

        /* Success Screen */
        .login-success {
          text-align: center;
          display: flex;
          flex-direction: column;
          gap: 1.5rem;
        }

        .login-success-icon {
          margin: 0 auto;
          width: 5rem;
          height: 5rem;
          border-radius: 50%;
          background: linear-gradient(to bottom right, #4ade80, #10b981);
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .login-checkmark {
          width: 2.5rem;
          height: 2.5rem;
          color: white;
        }

        .login-success-text h1 {
          font-size: 1.875rem;
          font-weight: 700;
          color: white;
          margin-bottom: 0.5rem;
        }

        .login-success-text p {
          color: rgba(255,255,255,0.8);
          margin-bottom: 0.25rem;
        }

        .login-success-subtext {
          color: rgba(255,255,255,0.6) !important;
        }

        .login-continue-btn {
          width: 100%;
          padding: 0.75rem;
          border-radius: 9999px;
          background: white;
          color: black;
          font-weight: 500;
          border: none;
          cursor: pointer;
          transition: background 0.2s;
        }

        .login-continue-btn:hover {
          background: rgba(255,255,255,0.9);
        }

        /* Pending Screen */
        .login-pending {
          text-align: center;
          display: flex;
          flex-direction: column;
          gap: 1rem;
          align-items: center;
        }

        .login-pending-icon {
          font-size: 4rem;
        }

        .login-pending h1 {
          font-size: 1.875rem;
          font-weight: 700;
          color: white;
        }

        .login-pending p {
          color: rgba(255,255,255,0.7);
        }

        .login-pending-subtext {
          color: rgba(255,255,255,0.5) !important;
          font-size: 0.875rem;
        }

        .login-back-btn {
          margin-top: 1rem;
          padding: 0.75rem 2rem;
          border-radius: 9999px;
          background: rgba(255,255,255,0.1);
          color: white;
          border: 1px solid rgba(255,255,255,0.2);
          cursor: pointer;
          transition: all 0.2s;
        }

        .login-back-btn:hover {
          background: rgba(255,255,255,0.2);
        }

        /* Face Mode */
        .login-face-mode, .login-register-mode, .login-manual-mode {
          text-align: center;
          display: flex;
          flex-direction: column;
          gap: 1.5rem;
        }

        .login-header h1 {
          font-size: 2.25rem;
          font-weight: 700;
          color: white;
          margin-bottom: 0.5rem;
        }

        .login-header p {
          font-size: 1.125rem;
          color: rgba(255,255,255,0.6);
        }

        .login-face-scanner {
          position: relative;
          margin: 0 auto;
          width: 12rem;
          height: 12rem;
        }

        .login-scanner-ring {
          position: absolute;
          inset: 0;
          border-radius: 50%;
          border: 4px solid rgba(255,255,255,0.3);
          transition: all 0.5s;
        }

        .login-scanner-ring.recognized {
          border-color: #4ade80;
          box-shadow: 0 0 30px rgba(74,222,128,0.5);
        }

        .login-scanner-ring.scanning {
          border-color: #60a5fa;
          box-shadow: 0 0 20px rgba(96,165,250,0.4);
        }

        .login-scanner-ring.not_recognized {
          border-color: #fb923c;
          box-shadow: 0 0 20px rgba(251,146,60,0.4);
        }

        .login-scanner-ring.loading {
          border-color: rgba(250,204,21,0.5);
        }

        .login-scanner-ring.error {
          border-color: #f87171;
        }

        .login-scanner-ping {
          position: absolute;
          inset: 0.5rem;
          border-radius: 50%;
          border: 2px solid rgba(96,165,250,0.3);
          animation: ping 1.5s infinite;
        }

        .login-scanner-pulse {
          position: absolute;
          inset: 1rem;
          border-radius: 50%;
          border: 1px solid rgba(96,165,250,0.2);
          animation: pulse 2s infinite;
        }

        .login-scanner-icon {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .login-scanner-icon svg {
          width: 5rem;
          height: 5rem;
          color: rgba(255,255,255,0.4);
        }

        .login-scanner-ring.recognized .login-scanner-icon svg {
          color: #4ade80;
        }

        .login-scanner-ring.error .login-scanner-icon svg {
          color: #f87171;
        }

        .login-status-message {
          font-size: 1.125rem;
          font-weight: 500;
        }

        .login-alternatives {
          padding-top: 1.5rem;
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
        }

        .login-divider {
          display: flex;
          align-items: center;
          gap: 1rem;
        }

        .login-divider::before,
        .login-divider::after {
          content: '';
          flex: 1;
          height: 1px;
          background: rgba(255,255,255,0.1);
        }

        .login-divider span {
          color: rgba(255,255,255,0.4);
          font-size: 0.875rem;
        }

        .login-alt-buttons {
          display: flex;
          gap: 0.75rem;
        }

        .login-alt-btn {
          flex: 1;
          padding: 0.75rem;
          border-radius: 9999px;
          background: transparent;
          color: rgba(255,255,255,0.7);
          border: 1px solid rgba(255,255,255,0.2);
          cursor: pointer;
          transition: all 0.2s;
        }

        .login-alt-btn:hover {
          background: rgba(255,255,255,0.05);
          color: white;
        }

        .login-alt-btn.primary {
          background: rgba(255,255,255,0.1);
          color: white;
        }

        .login-alt-btn.primary:hover {
          background: rgba(255,255,255,0.2);
        }

        /* Register Mode */
        .login-register-form {
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }

        .login-register-info {
          color: rgba(255,255,255,0.5);
          font-size: 0.875rem;
        }

        .login-input {
          width: 100%;
          padding: 0.75rem 1rem;
          border-radius: 9999px;
          background: rgba(255,255,255,0.05);
          border: 1px solid rgba(255,255,255,0.1);
          color: white;
          font-size: 1rem;
          text-align: center;
          outline: none;
          transition: border-color 0.2s;
        }

        .login-input::placeholder {
          color: rgba(255,255,255,0.4);
        }

        .login-input:focus {
          border-color: rgba(255,255,255,0.3);
        }

        .login-register-btn {
          width: 100%;
          padding: 0.75rem;
          border-radius: 9999px;
          background: rgba(255,255,255,0.1);
          color: rgba(255,255,255,0.4);
          border: none;
          cursor: not-allowed;
          font-weight: 500;
          transition: all 0.2s;
        }

        .login-register-btn.active {
          background: linear-gradient(to right, #a855f7, #ec4899);
          color: white;
          cursor: pointer;
        }

        .login-register-btn.active:hover {
          background: linear-gradient(to right, #9333ea, #db2777);
        }

        .login-capture-status {
          font-size: 0.875rem;
          animation: pulse 2s infinite;
          color: #c084fc;
        }

        .login-capture-status.error {
          color: #f87171;
        }

        .login-back-link {
          background: none;
          border: none;
          color: rgba(255,255,255,0.5);
          cursor: pointer;
          font-size: 0.875rem;
          transition: color 0.2s;
        }

        .login-back-link:hover {
          color: white;
        }

        /* Manual Mode */
        .login-manual-form {
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }

        .login-error {
          color: #f87171;
          font-size: 0.875rem;
        }

        .login-submit-btn {
          width: 100%;
          padding: 0.75rem;
          border-radius: 9999px;
          background: white;
          color: black;
          border: none;
          font-weight: 500;
          cursor: pointer;
          transition: background 0.2s;
        }

        .login-submit-btn:hover {
          background: rgba(255,255,255,0.9);
        }

        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }

        @keyframes ping {
          0% { transform: scale(1); opacity: 1; }
          75%, 100% { transform: scale(1.5); opacity: 0; }
        }
      `}</style>
    </div>
  );
}
