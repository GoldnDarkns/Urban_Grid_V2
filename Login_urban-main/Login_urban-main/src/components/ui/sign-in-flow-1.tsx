"use client";

import React, { useState, useMemo, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

// ============================================================
// FACE-REACTIVE PARTICLE SYSTEM WITH SHAPE TEMPLATES
// ============================================================

const PARTICLE_COUNT = 18000; // More particles for detailed city
const WORLD_SIZE = 1.35;

// Simplified to just Saturn shape for clean visual
const SHAPE_TEMPLATES = ['saturn'] as const;
type ShapeTemplate = typeof SHAPE_TEMPLATES[number];

// Shape colors
const SHAPE_COLORS: Record<ShapeTemplate, { hue: number; saturation: number }> = {
  saturn: { hue: 35, saturation: 0.85 },  // Warm golden/orange - Saturn
};

// Global state
let targetNDC = { x: 0, y: 0 };
let smoothNDC = { x: 0, y: 0 };
let faceFound = false;
let currentTemplate: ShapeTemplate = 'saturn';
let morphProgress = 0;
// Smooth transition value (0 = dispersed, 1 = fully formed)
let faceConfidence = 0;

// Types for face-api.js
declare global {
  interface Window {
    faceapi: any;
    FaceMesh: any;
    Camera: any;
  }
}

// Stored faces (in production, this would be in a database)
interface StoredFace {
  id: string;
  name: string;
  email: string;
  descriptor: number[];
  createdAt: string;
}

// Helper functions
function randn() {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

function generatePositions(): Float32Array {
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

function generateTemplatePositions(template: ShapeTemplate): Float32Array {
  const home = new Float32Array(PARTICLE_COUNT * 3);
  
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    let x = 0, y = 0, z = 0;
    
    // Saturn - planet with rings
    const inRing = Math.random() < 0.55; // 55% particles in ring
    
    if (inRing) {
      // Ring particles - beautiful tilted rings
      const ringAngle = Math.random() * Math.PI * 2;
      const innerRadius = 0.45;
      const outerRadius = 0.75;
      const ringRadius = innerRadius + Math.random() * (outerRadius - innerRadius);
      
      // Position in ring plane
      x = Math.cos(ringAngle) * ringRadius;
      y = Math.sin(ringAngle) * ringRadius * 0.3; // Flatten the ring
      z = Math.sin(ringAngle) * ringRadius * 0.15; // Slight tilt
      
      // Add some thickness and variation to the ring
      x += randn() * 0.02;
      y += randn() * 0.015;
      z += randn() * 0.008;
      
      // Create ring gaps (like Saturn's Cassini division)
      const distFromCenter = Math.sqrt(x*x + y*y*9 + z*z*36); // Accounting for flattening
      if (distFromCenter > 0.52 && distFromCenter < 0.56) {
        // Push particles out of the gap
        const pushDir = distFromCenter < 0.54 ? -1 : 1;
        const push = 0.04;
        x *= 1 + pushDir * push / distFromCenter;
        y *= 1 + pushDir * push / distFromCenter;
      }
    } else {
      // Planet core - spherical body
      const u = Math.random();
      const v = Math.random();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      const r = 0.28 + Math.random() * 0.05; // Core radius with variation
      
      x = r * Math.sin(phi) * Math.cos(theta);
      y = r * Math.sin(phi) * Math.sin(theta) * 0.95; // Slight flattening
      z = r * Math.cos(phi) * 0.9;
      
      // Add surface detail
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

function hslToRgb(h: number, s: number, l: number) {
  let r, g, b;
  if (s === 0) {
    r = g = b = l;
  } else {
    const hue2rgb = (p: number, q: number, t: number) => {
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
  const meshRef = useRef<THREE.Points>(null);
  
  const positions = useMemo(() => generatePositions(), []);
  const velocities = useMemo(() => new Float32Array(PARTICLE_COUNT * 3), []);
  const homePositions = useRef<Float32Array>(generateTemplatePositions('saturn'));
  const oldHomePositions = useRef<Float32Array>(new Float32Array(PARTICLE_COUNT * 3));
  const lastTemplateChange = useRef<number>(0);
  const currentTemplateIndex = useRef<number>(0);
  
  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, [positions]);

  // Uniforms with pulse/heartbeat effect for city visualization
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
          
          // Base pulse animation
          float basePulse = 0.9 + 0.1 * sin(uTime * 1.2 + position.x * 4.0 + position.y * 3.0 + position.z * 2.0);
          
          // Heartbeat wave pulse - emanates from center
          float distFromCenter = length(position.xy);
          float pulseWave = 1.0 - smoothstep(uPulseRadius - 0.15, uPulseRadius + 0.05, distFromCenter);
          pulseWave *= smoothstep(uPulseRadius - 0.4, uPulseRadius - 0.1, distFromCenter);
          vPulse = pulseWave * uPulseIntensity;
          
          // Size increases with pulse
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
          
          // Pulse makes particles glow brighter
          float pulseGlow = 1.0 + vPulse * 1.5;
          
          float a = (core + halo) * vAlpha * uGlow * pulseGlow;
          a = max(a, 0.15 * vAlpha);
          
          // Pulse adds a slight white tint (city lighting up)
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
    
    // Smooth transition between dispersed and formed states
    // faceConfidence gradually increases when face is found, decreases when lost
    // VERY slow transitions for pleasing visual effect
    const targetConfidence = faceFound ? 1.0 : 0.0;
    const transitionSpeed = faceFound ? 0.003 : 0.005; // Much slower formation and dispersion
    faceConfidence += (targetConfidence - faceConfidence) * transitionSpeed;
    faceConfidence = Math.max(0, Math.min(1, faceConfidence));
    
    const roamingMode = faceConfidence < 0.1;
    
    // Only change shapes when fully formed
    if (faceConfidence > 0.8 && t - lastTemplateChange.current > 5.0) {
      oldHomePositions.current.set(homePositions.current);
      currentTemplateIndex.current = (currentTemplateIndex.current + 1) % SHAPE_TEMPLATES.length;
      currentTemplate = SHAPE_TEMPLATES[currentTemplateIndex.current];
      homePositions.current = generateTemplatePositions(currentTemplate);
      lastTemplateChange.current = t;
      morphProgress = 0;
    }
    
    // Slower morph progress for smoother shape transitions
    if (morphProgress < 1.0) {
      morphProgress = Math.min(1.0, morphProgress + 0.008);
    }

    // Interpolate physics parameters based on faceConfidence for smooth transitions
    const attractionStrength = faceConfidence * 0.35; // Reduced from 0.55
    const morphStrength = faceConfidence * 0.45; // Reduced from 0.65
    const turbulence = 0.8 - (faceConfidence * 0.65); // Interpolate between 0.8 and 0.15

    const positionArray = geometry.attributes.position.array as Float32Array;
    
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const idx = i * 3;
      let px = positionArray[idx + 0];
      let py = positionArray[idx + 1];
      let pz = positionArray[idx + 2];
      let vx = velocities[idx + 0];
      let vy = velocities[idx + 1];
      let vz = velocities[idx + 2];

      let ax = 0, ay = 0, az = 0;

      // Roaming forces (always active, but scaled by inverse of faceConfidence)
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

      // Shape formation forces (scaled by faceConfidence)
      if (faceConfidence > 0.05) {
        // Gaze attraction (subtle, following face position)
        ax += (worldTargetX - px) * (0.002 * attractionStrength);
        ay += (worldTargetY - py) * (0.002 * attractionStrength);
        az += (0 - pz) * (0.001 * attractionStrength);
        
        // Shape morphing (pulling toward home positions)
        let targetX = homePositions.current[idx + 0];
        let targetY = homePositions.current[idx + 1];
        let targetZ = homePositions.current[idx + 2];
        
        if (morphProgress < 1.0) {
          const oldX = oldHomePositions.current[idx + 0];
          const oldY = oldHomePositions.current[idx + 1];
          const oldZ = oldHomePositions.current[idx + 2];
          targetX = oldX + (targetX - oldX) * morphProgress;
          targetY = oldY + (targetY - oldY) * morphProgress;
          targetZ = oldZ + (targetZ - oldZ) * morphProgress;
        }
        
        // Offset shape by gaze position
        targetX += worldTargetX * 0.3;
        targetY += worldTargetY * 0.3;
        
        // Gentler morphing force for smoother transitions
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

    // Heartbeat pulse effect - wave that emanates from center
    // Pulse every 2 seconds with a "heartbeat" pattern (two quick pulses)
    const pulseTime = t % 2.0;
    let pulseRadius = 0;
    let pulseIntensity = 0;
    
    if (!roamingMode) {
      // First beat
      if (pulseTime < 0.3) {
        pulseRadius = pulseTime * 4.0; // Fast expansion
        pulseIntensity = 1.0 - pulseTime * 2.5;
      }
      // Second beat (slightly delayed, slightly smaller)
      else if (pulseTime > 0.4 && pulseTime < 0.65) {
        pulseRadius = (pulseTime - 0.4) * 3.5;
        pulseIntensity = 0.7 * (1.0 - (pulseTime - 0.4) * 3.0);
      }
    }
    
    uniforms.uPulseRadius.value = pulseRadius;
    uniforms.uPulseIntensity.value = Math.max(0, pulseIntensity);

    // Dynamic color based on current template
    const shapeColor = SHAPE_COLORS[currentTemplate];
    let hue = shapeColor.hue;
    let saturation = shapeColor.saturation;
    
    if (roamingMode) {
      // Rainbow cycling when dispersed
      hue = (t * 25) % 360;
      saturation = 0.7;
    } else {
      // Subtle color breathing + pulse influence
      hue += Math.sin(t * 0.5) * 15;
      // Shift toward warmer colors during pulse
      if (pulseIntensity > 0) {
        hue = hue + (45 - hue) * pulseIntensity * 0.3;
      }
    }
    
    const c = hslToRgb(hue / 360, saturation, 0.6);
    uniforms.uColor.value.setRGB(c.r, c.g, c.b);

    // Camera movement
    camera.position.x = Math.sin(t * 0.12) * 0.04;
    camera.position.y = Math.cos(t * 0.10) * 0.03;
    camera.lookAt(0, 0, 0);
  });

  return <points ref={meshRef} geometry={geometry} material={material} />;
}

// ============================================================
// FACE RECOGNITION SYSTEM
// ============================================================

interface FaceRecognitionState {
  status: 'loading' | 'scanning' | 'recognized' | 'not_recognized' | 'error' | 'registering';
  message: string;
  recognizedUser?: StoredFace;
  confidence?: number;
}

// Face storage utilities (localStorage for demo - use database in production)
function getStoredFaces(): StoredFace[] {
  if (typeof window === 'undefined') return [];
  const stored = localStorage.getItem('registered_faces');
  return stored ? JSON.parse(stored) : [];
}

function storeFace(face: StoredFace) {
  const faces = getStoredFaces();
  faces.push(face);
  localStorage.setItem('registered_faces', JSON.stringify(faces));
  console.log('Face stored successfully:', face.name, 'Total faces:', faces.length);
  console.log('Stored descriptor sample (first 5):', face.descriptor.slice(0, 5));
}

function euclideanDistance(a: number[], b: number[]): number {
  return Math.sqrt(a.reduce((sum, val, i) => sum + Math.pow(val - b[i], 2), 0));
}

// ============================================================
// MAIN SIGN-IN PAGE COMPONENT
// ============================================================

interface SignInPageProps {
  className?: string;
}

const AnimatedNavLink = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a href={href} className="group relative inline-block overflow-hidden h-5 flex items-center text-sm">
    <div className="flex flex-col transition-transform duration-400 ease-out transform group-hover:-translate-y-1/2">
      <span className="text-gray-300">{children}</span>
      <span className="text-white">{children}</span>
    </div>
  </a>
);

function MiniNavbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [headerShapeClass, setHeaderShapeClass] = useState('rounded-full');
  const shapeTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (shapeTimeoutRef.current) clearTimeout(shapeTimeoutRef.current);
    if (isOpen) {
      setHeaderShapeClass('rounded-xl');
    } else {
      shapeTimeoutRef.current = setTimeout(() => setHeaderShapeClass('rounded-full'), 300);
    }
    return () => { if (shapeTimeoutRef.current) clearTimeout(shapeTimeoutRef.current); };
  }, [isOpen]);

  const logoElement = (
    <div className="relative w-5 h-5 flex items-center justify-center">
      <span className="absolute w-1.5 h-1.5 rounded-full bg-gray-200 top-0 left-1/2 transform -translate-x-1/2 opacity-80"></span>
      <span className="absolute w-1.5 h-1.5 rounded-full bg-gray-200 left-0 top-1/2 transform -translate-y-1/2 opacity-80"></span>
      <span className="absolute w-1.5 h-1.5 rounded-full bg-gray-200 right-0 top-1/2 transform -translate-y-1/2 opacity-80"></span>
      <span className="absolute w-1.5 h-1.5 rounded-full bg-gray-200 bottom-0 left-1/2 transform -translate-x-1/2 opacity-80"></span>
    </div>
  );

  const navLinksData = [
    { label: 'Manifesto', href: '#1' },
    { label: 'Careers', href: '#2' },
    { label: 'Discover', href: '#3' },
  ];

  return (
    <header className={`fixed top-6 left-1/2 transform -translate-x-1/2 z-20
                       flex flex-col items-center pl-6 pr-6 py-3 backdrop-blur-sm
                       ${headerShapeClass} border border-[#333] bg-[#1f1f1f57]
                       w-[calc(100%-2rem)] sm:w-auto transition-[border-radius] duration-0 ease-in-out`}>
      <div className="flex items-center justify-between w-full gap-x-6 sm:gap-x-8">
        <div className="flex items-center">{logoElement}</div>
        <nav className="hidden sm:flex items-center space-x-4 sm:space-x-6 text-sm">
          {navLinksData.map((link) => (
            <AnimatedNavLink key={link.href} href={link.href}>{link.label}</AnimatedNavLink>
          ))}
        </nav>
        <button className="sm:hidden flex items-center justify-center w-8 h-8 text-gray-300 focus:outline-none" 
                onClick={() => setIsOpen(!isOpen)}>
          {isOpen ? (
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
          ) : (
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16"></path></svg>
          )}
        </button>
      </div>
    </header>
  );
}

export const SignInPage = ({ className }: SignInPageProps) => {
  const [authMode, setAuthMode] = useState<'face' | 'manual' | 'register'>('face');
  const [faceState, setFaceState] = useState<FaceRecognitionState>({
    status: 'loading',
    message: 'Initializing camera...'
  });
  const [currentShape, setCurrentShape] = useState<string>('saturn');
  
  // Manual login state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  
  // Registration state - only username needed, face is the password!
  const [regName, setRegName] = useState("");
  const [isCapturingFace, setIsCapturingFace] = useState(false);
  
  // Success state
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loggedInUser, setLoggedInUser] = useState<string>("");
  const isLoggedInRef = useRef(false); // Ref to track login state in intervals
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const faceApiLoaded = useRef(false);
  const scanningInterval = useRef<NodeJS.Timeout | null>(null);

  // Update shape display
  useEffect(() => {
    const interval = setInterval(() => {
      if (faceFound) {
        setCurrentShape(currentTemplate);
      } else {
        setCurrentShape('dispersed');
      }
    }, 500);
    return () => clearInterval(interval);
  }, []);

  // Load face-api.js and start camera
  useEffect(() => {
    const init = async () => {
      try {
        // Dynamically import face-api
        const faceapi = await import('@vladmandic/face-api');
        
        // Load models from CDN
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
        
        // Start camera
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: 640, height: 480 }
        });
        
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          
          // Wait for video to be ready before playing
          await new Promise<void>((resolve) => {
            if (videoRef.current) {
              videoRef.current.onloadedmetadata = () => {
                console.log('Video ready:', videoRef.current?.videoWidth, 'x', videoRef.current?.videoHeight);
                resolve();
              };
            }
          });
          
          try {
            await videoRef.current.play();
          } catch (playError: any) {
            // Ignore AbortError - happens on rapid reloads, not critical
            if (playError.name !== 'AbortError') {
              throw playError;
            }
          }
          
          // Wait a moment for video to stabilize
          await new Promise(r => setTimeout(r, 500));
          
          console.log('Starting face scanning, video dimensions:', videoRef.current.videoWidth, 'x', videoRef.current.videoHeight);
          
          // Start face scanning
          startFaceScanning();
        }
      } catch (error: any) {
        console.error('Init error:', error);
        // Ignore AbortError as it's not critical
        if (error.name === 'AbortError') {
          return;
        }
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
        (videoRef.current.srcObject as MediaStream).getTracks().forEach(t => t.stop());
      }
    };
  }, []);

  const startFaceScanning = () => {
    if (scanningInterval.current) clearInterval(scanningInterval.current);
    
    setFaceState({ status: 'scanning', message: 'Looking for your face...' });
    
    scanningInterval.current = setInterval(async () => {
      if (!videoRef.current || !faceApiLoaded.current || !window.faceapi) {
        console.log('Scanning skipped - not ready');
        return;
      }
      
      try {
        // If already logged in, just do simple face tracking (no recognition needed)
        if (isLoggedInRef.current) {
          const simpleDetection = await window.faceapi
            .detectSingleFace(videoRef.current, new window.faceapi.TinyFaceDetectorOptions({ 
              inputSize: 224, // Smaller for faster tracking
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
          return; // Skip recognition logic when logged in
        }
        
        // Use TinyFaceDetector - faster and more forgiving
        const detection = await window.faceapi
          .detectSingleFace(videoRef.current, new window.faceapi.TinyFaceDetectorOptions({ 
            inputSize: 320, 
            scoreThreshold: 0.3 
          }))
          .withFaceLandmarks()
          .withFaceDescriptor();
        
        if (detection) {
          console.log('Face detected!', detection.detection.score);
          // IMPORTANT: Set faceFound to true so particles form shapes!
          faceFound = true;
          
          // Update gaze target based on face position - particles follow your face!
          const box = detection.detection.box;
          const centerX = (box.x + box.width / 2) / videoRef.current.videoWidth;
          const centerY = (box.y + box.height / 2) / videoRef.current.videoHeight;
          targetNDC.x = (0.5 - centerX) * 2;
          targetNDC.y = (centerY - 0.5) * 2;
          
          // Try to recognize face against stored faces
          const storedFaces = getStoredFaces();
          console.log('Checking against', storedFaces.length, 'stored faces');
          
          if (storedFaces.length === 0) {
            // Face detected but not registered - particles still form shapes!
            setFaceState({ 
              status: 'not_recognized', 
              message: 'Face detected! Register to enable login.' 
            });
            // Don't return - faceFound stays true so particles form shapes
          } else {
            // Try to match against stored faces
            let bestMatch: StoredFace | null = null;
            let bestDistance = Infinity;
            
            for (const stored of storedFaces) {
              const currentDescriptor = Array.from(detection.descriptor);
              console.log('Current face descriptor sample:', currentDescriptor.slice(0, 3));
              console.log('Stored face descriptor sample:', stored.descriptor.slice(0, 3));
              
              const distance = euclideanDistance(
                currentDescriptor, 
                stored.descriptor
              );
              console.log(`Face distance to ${stored.name}: ${distance.toFixed(4)} (threshold: 0.85)`);
              if (distance < bestDistance) {
                bestDistance = distance;
                bestMatch = stored;
              }
            }
            
            console.log(`Best match: ${bestMatch?.name}, distance: ${bestDistance.toFixed(4)}`);
            
            // Threshold for face recognition (lower = stricter, higher = more lenient)
            // TinyFaceDetector can produce more variable descriptors, so use higher threshold
            const RECOGNITION_THRESHOLD = 0.85;
            
            if (bestMatch && bestDistance < RECOGNITION_THRESHOLD) {
              const confidence = Math.round((1 - bestDistance / RECOGNITION_THRESHOLD) * 100);
              setFaceState({
                status: 'recognized',
                message: `Welcome back, ${bestMatch.name}!`,
                recognizedUser: bestMatch,
                confidence
              });
              
              // DON'T stop scanning - we need to keep tracking face for particle animation
              // Just mark as logged in after short delay
              setTimeout(() => {
                setLoggedInUser(bestMatch!.name);
                setIsLoggedIn(true);
                isLoggedInRef.current = true;
              }, 1500);
            } else {
              // Show distance info to help debug
              const distancePercent = Math.round(bestDistance * 100);
              setFaceState({ 
                status: 'not_recognized', 
                message: `Face not matched (${distancePercent}% different). Try registering again?` 
              });
            }
          }
        } else {
          // No face detected - particles disperse
          faceFound = false;
          targetNDC.x *= 0.95;
          targetNDC.y *= 0.95;
          setFaceState({ status: 'scanning', message: 'Looking for your face...' });
        }
      } catch (error) {
        console.error('Scan error:', error);
      }
    }, 300); // Faster scanning for better tracking
  };

  const handleRegisterFace = async () => {
    if (!regName) {
      return;
    }
    
    setIsCapturingFace(true);
    setFaceState({ status: 'registering', message: 'Hold still, capturing your face...' });
    
    // Clear existing scanning
    if (scanningInterval.current) clearInterval(scanningInterval.current);
    
    try {
      // Capture multiple frames for better accuracy
      const descriptors: Float32Array[] = [];
      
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
        startFaceScanning(); // Resume scanning
        return;
      }
      
      // Average the descriptors for better accuracy
      const avgDescriptor = new Array(128).fill(0);
      for (const desc of descriptors) {
        for (let i = 0; i < 128; i++) {
          avgDescriptor[i] += desc[i] / descriptors.length;
        }
      }
      
      // Store the face - only username needed!
      const newFace: StoredFace = {
        id: crypto.randomUUID(),
        name: regName,
        email: '', // Not needed - face is the auth
        descriptor: avgDescriptor,
        createdAt: new Date().toISOString()
      };
      
      storeFace(newFace);
      
      setFaceState({ 
        status: 'recognized', 
        message: `Face registered! Welcome, ${regName}!`,
        recognizedUser: newFace,
        confidence: 100
      });
      
      setTimeout(() => {
        setLoggedInUser(regName);
        setIsLoggedIn(true);
        isLoggedInRef.current = true;
      }, 1500);
      
    } catch (error) {
      console.error('Registration error:', error);
      setFaceState({ 
        status: 'error', 
        message: 'Registration failed. Try again.' 
      });
    }
    
    setIsCapturingFace(false);
  };

  const handleManualLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    
    // Check against stored faces (using email)
    const storedFaces = getStoredFaces();
    const user = storedFaces.find(f => f.email.toLowerCase() === email.toLowerCase());
    
    if (user) {
      // In production, you'd verify password hash
      setLoggedInUser(user.name);
      setIsLoggedIn(true);
      isLoggedInRef.current = true;
    } else {
      setLoginError("No account found with this email. Please register first.");
    }
  };

  // Shape icons
  const shapeIcons: Record<string, string> = {
    saturn: '🪐',
    dispersed: '✨'
  };
  
  const shapeLabels: Record<string, string> = {
    saturn: 'Saturn',
    dispersed: 'Dispersed'
  };

  const statusColors: Record<string, string> = {
    loading: 'text-yellow-400',
    scanning: 'text-blue-400',
    recognized: 'text-green-400',
    not_recognized: 'text-orange-400',
    error: 'text-red-400',
    registering: 'text-purple-400',
  };

  return (
    <div className={cn("flex w-[100%] flex-col min-h-screen bg-black relative", className)}>
      {/* Particle Background */}
      <div className="absolute inset-0 z-0">
        {/* Hidden video for face detection */}
        {/* Hidden video for face detection - needs proper size for face-api to work */}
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
        
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(0,0,0,0.15)_0%,_rgba(0,0,0,0.4)_100%)]" />
      </div>

      {/* Status Indicator */}
      <div className="fixed top-4 right-4 z-50 flex items-center gap-3 px-4 py-2 rounded-full bg-black/60 backdrop-blur-md border border-white/15">
        <div className="flex items-center gap-2">
          <div className={cn(
            "w-2 h-2 rounded-full",
            faceState.status === 'recognized' && "bg-green-400 shadow-[0_0_10px_rgba(74,222,128,0.7)]",
            faceState.status === 'scanning' && "bg-blue-400 shadow-[0_0_10px_rgba(96,165,250,0.7)] animate-pulse",
            faceState.status === 'loading' && "bg-yellow-400 shadow-[0_0_10px_rgba(250,204,21,0.7)]",
            faceState.status === 'not_recognized' && "bg-orange-400 shadow-[0_0_10px_rgba(251,146,60,0.7)]",
            faceState.status === 'error' && "bg-red-400 shadow-[0_0_10px_rgba(248,113,113,0.7)]",
            faceState.status === 'registering' && "bg-purple-400 shadow-[0_0_10px_rgba(192,132,252,0.7)] animate-pulse"
          )} />
          <span className={cn("text-xs font-medium", statusColors[faceState.status])}>
            {faceState.status === 'recognized' ? 'Recognized' : 
             faceState.status === 'scanning' ? 'Scanning' :
             faceState.status === 'registering' ? 'Registering' : 
             faceState.status}
          </span>
        </div>
        <div className="w-px h-4 bg-white/20" />
        <div className="flex items-center gap-1.5">
          <span className="text-sm">{shapeIcons[currentShape] || '✨'}</span>
          <span className="text-xs text-white/60">{shapeLabels[currentShape] || currentShape}</span>
        </div>
      </div>

      <div className="relative z-10 flex flex-col flex-1">
        <MiniNavbar />

        <div className="flex flex-1 flex-col lg:flex-row">
          <div className="flex-1 flex flex-col justify-center items-center">
            <div className="w-full mt-[100px] max-w-md px-4">
              <AnimatePresence mode="wait">
                {isLoggedIn ? (
                  // Success Screen
                  <motion.div
                    key="success"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="space-y-6 text-center"
                  >
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', delay: 0.2 }}
                      className="mx-auto w-20 h-20 rounded-full bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center"
                    >
                      <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    </motion.div>
                    <div>
                      <h1 className="text-3xl font-bold text-white">Welcome, {loggedInUser}!</h1>
                      <p className="text-white/60 mt-2">You're now logged in</p>
                    </div>
                    <button className="w-full py-3 rounded-full bg-white text-black font-medium hover:bg-white/90 transition">
                      Continue to Dashboard
                    </button>
                  </motion.div>
                ) : authMode === 'face' ? (
                  // Face ID Login Screen
                  <motion.div
                    key="face"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="space-y-6 text-center"
                  >
                    <div className="space-y-2">
                      <h1 className="text-4xl font-bold text-white">Face ID Login</h1>
                      <p className="text-lg text-white/60">Look at the camera to sign in</p>
                    </div>

                    {/* Face scanning indicator */}
                    <div className="relative mx-auto w-48 h-48">
                      <div className={cn(
                        "absolute inset-0 rounded-full border-4 transition-all duration-500",
                        faceState.status === 'recognized' && "border-green-400 shadow-[0_0_30px_rgba(74,222,128,0.5)]",
                        faceState.status === 'scanning' && "border-blue-400 shadow-[0_0_20px_rgba(96,165,250,0.4)] animate-pulse",
                        faceState.status === 'not_recognized' && "border-orange-400 shadow-[0_0_20px_rgba(251,146,60,0.4)]",
                        faceState.status === 'loading' && "border-yellow-400/50",
                        faceState.status === 'error' && "border-red-400"
                      )} />
                      
                      {/* Scanning animation rings */}
                      {faceState.status === 'scanning' && (
                        <>
                          <div className="absolute inset-2 rounded-full border-2 border-blue-400/30 animate-ping" />
                          <div className="absolute inset-4 rounded-full border border-blue-400/20 animate-pulse" />
                        </>
                      )}
                      
                      {/* Icon */}
                      <div className="absolute inset-0 flex items-center justify-center">
                        {faceState.status === 'recognized' ? (
                          <svg className="w-20 h-20 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        ) : faceState.status === 'error' ? (
                          <svg className="w-20 h-20 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                          </svg>
                        ) : (
                          <svg className="w-20 h-20 text-white/40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 9h.008M9 9h.008M12 17c2.5 0 4-1.5 4-3H8c0 1.5 1.5 3 4 3zM3 12c0-4.97 4.03-9 9-9s9 4.03 9 9-4.03 9-9 9-9-4.03-9-9z" />
                          </svg>
                        )}
                      </div>
                    </div>

                    {/* Status message */}
                    <p className={cn("text-lg font-medium", statusColors[faceState.status])}>
                      {faceState.message}
                    </p>
                    
                    {faceState.confidence && (
                      <p className="text-sm text-white/50">Confidence: {faceState.confidence}%</p>
                    )}

                    {/* Alternative options */}
                    <div className="pt-6 space-y-3">
                      <div className="flex items-center gap-4">
                        <div className="h-px bg-white/10 flex-1" />
                        <span className="text-white/40 text-sm">or</span>
                        <div className="h-px bg-white/10 flex-1" />
                      </div>
                      
                      <div className="flex gap-3">
                        <button
                          onClick={() => setAuthMode('manual')}
                          className="flex-1 py-3 rounded-full border border-white/20 text-white/70 hover:bg-white/5 hover:text-white transition"
                        >
                          Manual Login
                        </button>
                        <button
                          onClick={() => setAuthMode('register')}
                          className="flex-1 py-3 rounded-full bg-white/10 text-white hover:bg-white/20 transition"
                        >
                          Register Face
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ) : authMode === 'manual' ? (
                  // Manual Login Screen
                  <motion.div
                    key="manual"
                    initial={{ opacity: 0, x: 50 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -50 }}
                    className="space-y-6 text-center"
                  >
                    <div className="space-y-2">
                      <h1 className="text-4xl font-bold text-white">Manual Login</h1>
                      <p className="text-lg text-white/60">Sign in with your credentials</p>
                    </div>

                    <form onSubmit={handleManualLogin} className="space-y-4">
                      <input
                        type="email"
                        placeholder="Email address"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full py-3 px-4 rounded-full bg-white/5 border border-white/10 text-white placeholder-white/40 focus:outline-none focus:border-white/30"
                        required
                      />
                      <input
                        type="password"
                        placeholder="Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full py-3 px-4 rounded-full bg-white/5 border border-white/10 text-white placeholder-white/40 focus:outline-none focus:border-white/30"
                        required
                      />
                      
                      {loginError && (
                        <p className="text-red-400 text-sm">{loginError}</p>
                      )}
                      
                      <button
                        type="submit"
                        className="w-full py-3 rounded-full bg-white text-black font-medium hover:bg-white/90 transition"
                      >
                        Sign In
                      </button>
                    </form>

                    <div className="pt-4 space-y-3">
                      <div className="flex items-center gap-4">
                        <div className="h-px bg-white/10 flex-1" />
                        <span className="text-white/40 text-sm">or</span>
                        <div className="h-px bg-white/10 flex-1" />
                      </div>
                      
                      <div className="flex gap-3">
                        <button
                          onClick={() => { setAuthMode('face'); startFaceScanning(); }}
                          className="flex-1 py-3 rounded-full border border-white/20 text-white/70 hover:bg-white/5 hover:text-white transition"
                        >
                          Use Face ID
                        </button>
                        <button
                          onClick={() => setAuthMode('register')}
                          className="flex-1 py-3 rounded-full bg-white/10 text-white hover:bg-white/20 transition"
                        >
                          Register
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  // Registration Screen
                  <motion.div
                    key="register"
                    initial={{ opacity: 0, x: 50 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -50 }}
                    className="space-y-6 text-center"
                  >
                    <div className="space-y-2">
                      <h1 className="text-4xl font-bold text-white">Register</h1>
                      <p className="text-lg text-white/60">Create account with Face ID</p>
                    </div>

                    <div className="space-y-4">
                      <p className="text-white/50 text-sm">
                        Your face is your password. Just enter your name!
                      </p>
                      
                      <input
                        type="text"
                        placeholder="Enter your name"
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        className="w-full py-3 px-4 rounded-full bg-white/5 border border-white/10 text-white placeholder-white/40 focus:outline-none focus:border-white/30 text-center text-lg"
                        required
                      />
                      
                      <button
                        onClick={handleRegisterFace}
                        disabled={!regName || isCapturingFace}
                        className={cn(
                          "w-full py-3 rounded-full font-medium transition",
                          regName && !isCapturingFace
                            ? "bg-gradient-to-r from-purple-500 to-pink-500 text-white hover:from-purple-600 hover:to-pink-600"
                            : "bg-white/10 text-white/40 cursor-not-allowed"
                        )}
                      >
                        {isCapturingFace ? 'Capturing Face...' : 'Register My Face'}
                      </button>
                      
                      {(faceState.status === 'registering' || faceState.status === 'error') && (
                        <p className={cn(
                          "text-sm animate-pulse text-center",
                          faceState.status === 'error' ? 'text-red-400' : 'text-purple-400'
                        )}>
                          {faceState.message}
                        </p>
                      )}
                    </div>

                    <div className="pt-4">
                      <button
                        onClick={() => { setAuthMode('face'); startFaceScanning(); }}
                        className="text-white/50 hover:text-white text-sm transition"
                      >
                        ← Back to Face ID Login
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Terms */}
              {!isLoggedIn && (
                <p className="text-xs text-white/30 text-center mt-8">
                  By signing in, you agree to our{' '}
                  <Link href="#" className="underline hover:text-white/50">Terms</Link> and{' '}
                  <Link href="#" className="underline hover:text-white/50">Privacy Policy</Link>.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SignInPage;
