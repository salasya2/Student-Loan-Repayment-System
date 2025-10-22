# FastAPI Backend

## Setup

```bash
cd backend
python -m venv .venv
. .venv/Scripts/activate  # Windows PowerShell: .venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

- CORS allows the Vite dev server at http://localhost:5173
- Health check: GET http://localhost:8000/health

## Endpoints
- GET /employees
- POST /employees/upload (multipart file field name: `file`)
- GET /employees/{id}
- POST /employees/{id}/opt-in { annualContribution, employerMatch }
- POST /chat { messages: [{role,text}], annualContribution, employerMatch }

Data is stored in memory for demo purposes.
