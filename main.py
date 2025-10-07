# main.py

import os
import json
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from mask import PIIMasker

from chat import ChatBot
from complete_auto_refresh_auth import create_client

# Initialize FastAPI
app = FastAPI(title="Chatbot API", version="3.0")

# Allow requests from all origins (you can restrict this later)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # restrict later for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load credentials
creds = json.load(open("credentials.json"))
username = creds["cognito_username"]
password = creds["cognito_password"]
bearer_token = creds["bearer_token"]

# LLM endpoint
litellm_proxy_endpoint = os.environ.get(
    "litellm_proxy_endpoint",
    "https://api-llm.ctl-gait.clientlabsaft.com"
)

# Authenticate once at startup
client = create_client(
    username=username,
    password=password,
    bearer_token=bearer_token
)
cognito_jwt_token = client.cognito_auth.get_access_key()

# Initialize chatbot with pre-authenticated credentials
bot = ChatBot(
    bearer_token=bearer_token,
    cognito_jwt_token=cognito_jwt_token,
    llm_endpoint=litellm_proxy_endpoint
)

# Request model
class ChatRequest(BaseModel):
    message: str

#pii masker initialization
pii_masker = PIIMasker()

@app.post("/chat")
async def chat_endpoint(req: ChatRequest):
    """
    Handles chat requests and returns chatbot responses.
    """
    masked_message = pii_masker.mask_pii(req.message)
    print(masked_message)
    response = bot.ask(masked_message)
    return {
        "message": req.message,
        "response": response
    }
