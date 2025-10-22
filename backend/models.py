from pydantic import BaseModel, Field, GetJsonSchemaHandler
from pydantic.json_schema import JsonSchemaValue
from pydantic_core import core_schema
from typing import Optional, Any, List
from datetime import datetime
from bson import ObjectId

class PyObjectId(ObjectId):
    @classmethod
    def __get_pydantic_core_schema__(
        cls, source_type: Any, handler: GetJsonSchemaHandler
    ) -> core_schema.CoreSchema:
        return core_schema.no_info_plain_validator_function(cls.validate)

    @classmethod
    def validate(cls, v):
        if isinstance(v, ObjectId):
            return v
        if isinstance(v, str):
            if ObjectId.is_valid(v):
                return ObjectId(v)
        raise ValueError("Invalid ObjectId")

    @classmethod
    def __get_pydantic_json_schema__(
        cls, field_schema: JsonSchemaValue, handler: GetJsonSchemaHandler
    ) -> JsonSchemaValue:
        return {"type": "string"}

class Employee(BaseModel):
    id: Optional[PyObjectId] = Field(default_factory=PyObjectId, alias="_id")
    name: Optional[str] = None
    email: Optional[str] = None
    salary: Optional[float] = None
    hasLoan: Optional[bool] = None
    loanAmount: Optional[float] = None
    optedIn: Optional[bool] = None
    annualContribution: Optional[float] = None
    employerMatch: Optional[float] = None
    yearsToPayoff: Optional[float] = None
    createdAt: Optional[datetime] = Field(default_factory=datetime.utcnow)
    updatedAt: Optional[datetime] = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}
        json_schema_extra = {
            "example": {
                "name": "John Doe",
                "email": "john.doe@company.com",
                "salary": 75000.0,
                "hasLoan": True,
                "loanAmount": 25000.0,
                "optedIn": False,
                "annualContribution": 0.0,
                "employerMatch": 0.0
            }
        }

class OptInRequest(BaseModel):
    annualContribution: float
    employerMatch: float

class ChatMessage(BaseModel):
    role: str
    text: str

class ChatRequest(BaseModel):
    messages: List[ChatMessage]
    loanAmount: Optional[float] = None
    annualContribution: Optional[float] = None
    employerMatch: Optional[float] = None

class InsightsRequest(BaseModel):
    employees: List[Employee]