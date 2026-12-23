
from fastapi import FastAPI

# Create FastAPI application
app = FastAPI()

# First API endpoint
@app.get("/")
def home():
    return {
        "message": "Welcome to my first FastAPI application!"
    }

# About endpoint
@app.get("/about")
def about():
    return {
        "name": "My First FastAPI Project",
        "technology": "Python FastAPI"
    }

# Greeting endpoint
@app.get("/hello/{name}")
def greeting(name: str):
    return {
        "message": f"Hello {name}, Welcome to FastAPI!"
    }
