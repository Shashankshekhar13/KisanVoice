from fastapi import APIRouter, HTTPException

from app.schemas.profile import FeedbackRequest, ProfileCreate, ProfileResponse, ScanRecord
from app.services import profiles

router = APIRouter(tags=["profile"])


@router.post("/profile", response_model=ProfileResponse)
def create_profile(body: ProfileCreate):
    return profiles.create_profile(body)


@router.get("/profile/{profile_id}", response_model=ProfileResponse)
def get_profile(profile_id: str):
    p = profiles.get_profile(profile_id)
    if not p:
        raise HTTPException(status_code=404, detail="Profile not found.")
    return p


@router.delete("/profile/{profile_id}")
def delete_profile(profile_id: str):
    if not profiles.delete_profile(profile_id):
        raise HTTPException(status_code=404, detail="Profile not found.")
    return {"deleted": True}


@router.get("/profile/{profile_id}/history", response_model=list[ScanRecord])
def get_history(profile_id: str):
    if not profiles.get_profile(profile_id):
        raise HTTPException(status_code=404, detail="Profile not found.")
    return profiles.list_history(profile_id)


@router.post("/scans/{scan_id}/feedback")
def submit_feedback(scan_id: str, body: FeedbackRequest):
    if not profiles.set_scan_feedback(scan_id, body.helpful):
        raise HTTPException(status_code=404, detail="Scan not found.")
    return {"ok": True, "scan_id": scan_id, "helpful": body.helpful}
