# chat.py

from langchain.chat_models import ChatOpenAI
from langchain.schema import HumanMessage, SystemMessage

class ChatBot:
    def __init__(self, bearer_token: str, cognito_jwt_token: str, llm_endpoint: str):
        """
        Initialize the chatbot with pre-authenticated credentials.
        """
        self.chat = ChatOpenAI(
            openai_api_base=llm_endpoint,
            model="Anthropic Claude-V3.5 Sonnet Vertex AI (Internal)",
            temperature=0,
            api_key=bearer_token,
            streaming=False,
            default_headers={
                "x-api-key": f"Bearer {bearer_token}",
                "Authorization": f"Bearer {cognito_jwt_token}"
            }
        )

    def ask(self, user_message: str) -> str:
        """
        Send user message to the LLM and get the response.
        """
        messages = [
            SystemMessage(content="You are a helpful instruction-following AI assistant. Respond in markdown."),
            HumanMessage(content=user_message),
        ]
        try:
            response = self.chat(messages)
            return response.content
        except Exception as e:
            return f"Error: {e}"
