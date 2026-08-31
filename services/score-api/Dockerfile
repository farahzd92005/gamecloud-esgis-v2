FROM python:3.12-alpine
RUN adduser -D -u 1000 appuser
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app.py .
USER appuser
EXPOSE 3003
CMD ["gunicorn", "--bind", "0.0.0.0:3003", "--workers", "2", "--timeout", "120", "app:app"]