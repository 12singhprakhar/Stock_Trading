# Stage 1: Build the React frontend
FROM node:20-alpine AS frontend-builder
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm install
COPY frontend/ .
RUN npm run build

# Stage 2: Serve with FastAPI
FROM python:3.11-slim
WORKDIR /app

# Copy backend requirements and install
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy backend code
COPY backend/ .

# Copy built frontend from Stage 1 into backend's dist folder
# In main.py, we expect the dist folder to be at the same level as main.py
COPY --from=frontend-builder /app/frontend/dist /app/dist

# Expose port (Cloud Run defaults to 8080 or port specified in PORT env var)
ENV PORT=8080
EXPOSE 8080

# Command to run FastAPI server using uvicorn
CMD ["sh", "-c", "uvicorn main:app --host 0.0.0.0 --port ${PORT}"]
