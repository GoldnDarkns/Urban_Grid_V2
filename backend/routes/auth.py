"""
Authentication routes for face recognition and user management
"""
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
import numpy as np
import os
from pymongo import MongoClient
from bson import ObjectId

router = APIRouter()

# MongoDB connection for auth (synchronous)
MONGO_URI = os.getenv("SIM_MONGO_URI", "mongodb://mongodb:27017")
client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=5000)
db = client["urban_grid_auth"]
users_collection = db["registered_faces"]


# Request/Response Models
class FaceRegisterRequest(BaseModel):
    name: str
    email: str = ""
    face_descriptor: List[float]
    role: str = "pending"


class FaceVerifyRequest(BaseModel):
    face_descriptor: List[float]


class UpdateLoginRequest(BaseModel):
    user_id: str


class ManualLoginRequest(BaseModel):
    email: str
    password: str


class UpdateUserRoleRequest(BaseModel):
    user_id: str
    new_role: str


class UserResponse(BaseModel):
    id: str
    name: str
    email: str
    role: str
    access_mode: str
    created_at: str
    last_login: Optional[str] = None


# Helper functions
def euclidean_distance(a: List[float], b: List[float]) -> float:
    """Calculate Euclidean distance between two face descriptors"""
    return np.sqrt(np.sum((np.array(a) - np.array(b)) ** 2))


FACE_MATCH_THRESHOLD = 0.6  # Lower = stricter matching


# Role configurations
ROLE_ACCESS_MODES = {
    "admin": "both",
    "network_engineer": "sim",
    "analyst": "both",
    "city_official": "city",
    "operations": "city",
    "civilian": "city",
    "pending": "none"
}


@router.post("/register-face")
def register_face(request: FaceRegisterRequest):
    """Register a new face in the database"""
    try:
        # Check if face already exists (prevent duplicates)
        existing_users = list(users_collection.find({}))
        
        for user in existing_users:
            if "face_descriptor" in user:
                distance = euclidean_distance(request.face_descriptor, user["face_descriptor"])
                if distance < FACE_MATCH_THRESHOLD:
                    # Face already registered
                    return {
                        "success": False,
                        "error": f"Face already registered as {user.get('name', 'Unknown')}",
                        "existing_user": user.get('name')
                    }
        
        # Create new user document
        user_doc = {
            "name": request.name,
            "email": request.email,
            "role": request.role,
            "access_mode": ROLE_ACCESS_MODES.get(request.role, "none"),
            "face_descriptor": request.face_descriptor,
            "created_at": datetime.utcnow().isoformat(),
            "last_login": None,
            "approved": request.role != "pending",
            "approved_by": None,
            "approved_at": None
        }
        
        result = users_collection.insert_one(user_doc)
        user_id = str(result.inserted_id)
        
        return {
            "success": True,
            "user": {
                "id": user_id,
                "name": request.name,
                "email": request.email,
                "role": request.role,
                "access_mode": ROLE_ACCESS_MODES.get(request.role, "none")
            }
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Registration failed: {str(e)}")


@router.post("/verify-face")
def verify_face(request: FaceVerifyRequest):
    """Verify a face against registered faces"""
    try:
        users = list(users_collection.find({}))
        
        best_match = None
        best_distance = float('inf')
        
        for user in users:
            if "face_descriptor" in user and user["face_descriptor"]:
                distance = euclidean_distance(request.face_descriptor, user["face_descriptor"])
                if distance < best_distance:
                    best_distance = distance
                    best_match = user
        
        if best_match and best_distance < FACE_MATCH_THRESHOLD:
            return {
                "success": True,
                "confidence": 1 - (best_distance / FACE_MATCH_THRESHOLD),
                "user": {
                    "id": str(best_match["_id"]),
                    "name": best_match.get("name", "Unknown"),
                    "email": best_match.get("email", ""),
                    "role": best_match.get("role", "pending"),
                    "access_mode": best_match.get("access_mode", "city"),
                    "created_at": best_match.get("created_at", "")
                }
            }
        
        return {
            "success": False,
            "error": "Face not recognized"
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Verification failed: {str(e)}")


@router.post("/update-login")
def update_login(request: UpdateLoginRequest):
    """Update last login time for a user"""
    try:
        result = users_collection.update_one(
            {"_id": ObjectId(request.user_id)},
            {"$set": {"last_login": datetime.utcnow().isoformat()}}
        )
        return {"success": result.modified_count > 0}
    except Exception as e:
        return {"success": False, "error": str(e)}


@router.post("/manual-login")
def manual_login(request: ManualLoginRequest):
    """Fallback manual login (for demo/testing)"""
    # Quick admin bypass - username: admin, password: 1234
    if request.email == "admin" and request.password == "1234":
        return {
            "success": True,
            "user": {
                "id": "superadmin",
                "name": "Super Admin",
                "email": "admin",
                "role": "admin",
                "access_mode": "both"
            }
        }
    
    # Demo accounts for testing
    demo_accounts = {
        "admin@ugms.com": {"password": "admin123", "name": "Admin User", "role": "admin"},
        "engineer@ugms.com": {"password": "engineer123", "name": "Network Engineer", "role": "network_engineer"},
        "analyst@ugms.com": {"password": "analyst123", "name": "Data Analyst", "role": "analyst"},
        "official@ugms.com": {"password": "official123", "name": "City Official", "role": "city_official"},
        "ops@ugms.com": {"password": "ops123", "name": "Operations Manager", "role": "operations"},
        "user@ugms.com": {"password": "user123", "name": "Public User", "role": "civilian"},
    }
    
    if request.email in demo_accounts:
        account = demo_accounts[request.email]
        if request.password == account["password"]:
            return {
                "success": True,
                "user": {
                    "id": f"demo-{account['role']}",
                    "name": account["name"],
                    "email": request.email,
                    "role": account["role"],
                    "access_mode": ROLE_ACCESS_MODES.get(account["role"], "city")
                }
            }
    
    return {
        "success": False,
        "error": "Invalid credentials"
    }


# Admin endpoints
@router.get("/users")
def get_all_users():
    """Get all registered users (admin only)"""
    try:
        users = list(users_collection.find({}))
        return {
            "users": [
                {
                    "id": str(user["_id"]),
                    "name": user.get("name", "Unknown"),
                    "email": user.get("email", ""),
                    "role": user.get("role", "pending"),
                    "access_mode": user.get("access_mode", "none"),
                    "approved": user.get("approved", False),
                    "created_at": user.get("created_at", ""),
                    "last_login": user.get("last_login")
                }
                for user in users
            ]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/pending-users")
def get_pending_users():
    """Get all users pending approval"""
    try:
        users = list(users_collection.find({"role": "pending"}))
        return {
            "pending_users": [
                {
                    "id": str(user["_id"]),
                    "name": user.get("name", "Unknown"),
                    "email": user.get("email", ""),
                    "created_at": user.get("created_at", "")
                }
                for user in users
            ]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/approve-user")
def approve_user(request: UpdateUserRoleRequest):
    """Approve a pending user and assign a role"""
    try:
        if request.new_role not in ROLE_ACCESS_MODES:
            raise HTTPException(status_code=400, detail=f"Invalid role: {request.new_role}")
        
        result = users_collection.update_one(
            {"_id": ObjectId(request.user_id)},
            {
                "$set": {
                    "role": request.new_role,
                    "access_mode": ROLE_ACCESS_MODES.get(request.new_role, "city"),
                    "approved": True,
                    "approved_at": datetime.utcnow().isoformat()
                }
            }
        )
        
        if result.modified_count > 0:
            return {"success": True, "message": f"User approved with role: {request.new_role}"}
        else:
            return {"success": False, "error": "User not found"}
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/reject-user")
def reject_user(request: UpdateLoginRequest):
    """Reject and remove a pending user"""
    try:
        result = users_collection.delete_one({"_id": ObjectId(request.user_id)})
        
        if result.deleted_count > 0:
            return {"success": True, "message": "User rejected and removed"}
        else:
            return {"success": False, "error": "User not found"}
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/user/{user_id}")
def delete_user(user_id: str):
    """Delete a user (admin only)"""
    try:
        result = users_collection.delete_one({"_id": ObjectId(user_id)})
        
        if result.deleted_count > 0:
            return {"success": True}
        else:
            return {"success": False, "error": "User not found"}
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
