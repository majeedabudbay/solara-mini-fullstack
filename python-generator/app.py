from fastapi import FastAPI
from pydantic import BaseModel
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import os
import uvicorn
import requests
import base64
import io
import time

OUTPUT_DIR = Path(__file__).resolve().parent / "output"
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

app = FastAPI(title="Python Generator Service")

# Global variable to track Stability AI service status
stability_service_available = False
last_stability_check = 0
STABILITY_CHECK_INTERVAL = 300  # Check every 5 minutes

def check_stability_service():
    """Check if Stability AI services are available"""
    global stability_service_available, last_stability_check
    
    current_time = time.time()
    if current_time - last_stability_check < STABILITY_CHECK_INTERVAL:
        return stability_service_available
    
    last_stability_check = current_time
    api_key = os.environ.get("STABILITY_API_KEY")
    
    if not api_key:
        stability_service_available = False
        return False
    
    try:
        test_url = "https://api.stability.ai/v1/user/balance"
        headers = {"Authorization": f"Bearer {api_key}"}
        
        response = requests.get(test_url, headers=headers, timeout=10)
        
        if response.status_code == 200:
            print("Stability AI services are available!")
            stability_service_available = True
            return True
        else:
            print(f"Stability AI check failed: {response.status_code}")
            stability_service_available = False
            return False
            
    except Exception as e:
        print(f"Stability AI service check failed: {e}")
        stability_service_available = False
        return False


class GenerateRequest(BaseModel):
    campaignId: str
    prompt: str


@app.get("/status")
def get_status():
    """Get the current status of AI services"""
    stability_status = check_stability_service()
    return {
        "stability_available": stability_status,
        "last_check": last_stability_check,
        "next_check_in": max(0, STABILITY_CHECK_INTERVAL - (time.time() - last_stability_check)),
        "message": "Stability AI is back online!" if stability_status else "Stability AI services are currently unavailable"
    }


@app.get("/test-token")
def test_token():
    """Test endpoint to check token permissions"""
    api_key = os.environ.get("STABILITY_API_KEY")
    if not api_key:
        return {"error": "No STABILITY_API_KEY found"}
    
    try:
        test_url = "https://api.stability.ai/v1/user/balance"
        headers = {"Authorization": f"Bearer {api_key}"}
        
        response = requests.get(test_url, headers=headers, timeout=30)
        return {
            "token_available": bool(api_key),
            "token_preview": f"{api_key[:10]}...",
            "test_results": {"stability_ai_balance": {"status": response.status_code, "message": response.text[:200] if response.text else "No response text"}}
        }
    except Exception as e:
        return {"error": f"Stability AI token test failed: {e}"}


@app.get("/health")
def health():
    return {"status": "ok"}


def generate_image_with_free_service(prompt: str, image_path: Path):
    """Try to generate image using a free service"""
    try:
        unsplash_access_key = os.environ.get("UNSPLASH_ACCESS_KEY")
        if unsplash_access_key:
            search_url = f"https://api.unsplash.com/search/photos?query={prompt.replace(' ', '+')}&per_page=1"
            headers = {"Authorization": f"Client-ID {unsplash_access_key}"}
            
            response = requests.get(search_url, headers=headers)
            if response.status_code == 200:
                data = response.json()
                if data.get("results"):
                    photo_url = data["results"][0]["urls"]["regular"]
                    img_response = requests.get(photo_url)
                    if img_response.status_code == 200:
                        with open(image_path, "wb") as f:
                            f.write(img_response.content)
                        print(f"Image downloaded from Unsplash: {image_path}")
                        return True
        
        pexels_api_key = os.environ.get("PEXELS_API_KEY")
        if pexels_api_key:
            search_url = f"https://api.pexels.com/v1/search?query={prompt.replace(' ', '+')}&per_page=1"
            headers = {"Authorization": pexels_api_key}
            
            response = requests.get(search_url, headers=headers)
            if response.status_code == 200:
                data = response.json()
                if data.get("photos"):
                    photo_url = data["photos"][0]["src"]["large"]
                    img_response = requests.get(photo_url)
                    if img_response.status_code == 200:
                        with open(image_path, "wb") as f:
                            f.write(img_response.content)
                        print(f"Image downloaded from Pexels: {image_path}")
                        return True
        
        return False
    except Exception as e:
        print(f"Free image service error: {e}")
        return False


@app.post("/generate")
def generate(req: GenerateRequest):
    api_key = os.environ.get("GEMINI_API_KEY")
    text_output: str
    if api_key:
        try:
            import google.generativeai as genai

            genai.configure(api_key=api_key)
            model = genai.GenerativeModel("gemini-1.5-flash")
            response = model.generate_content(req.prompt)
            text_output = response.text or f"Generated text for: {req.prompt}"
        except Exception as e:
            print(f"Gemini error: {e}")
            text_output = f"Generated text for prompt: {req.prompt}"
    else:
        text_output = f"Generated text for prompt: {req.prompt}"

    image_path = OUTPUT_DIR / f"{req.campaignId}.png"
    image_generated = False
    
    try:
        api_key = os.environ.get("STABILITY_API_KEY")
        print(f"STABILITY_API_KEY available: {bool(api_key)}")
        
        if api_key:
            if check_stability_service():
                print("Stability AI services are available! Attempting real AI image generation...")
                
                models = [
                    "stable-diffusion-xl-1024-v1-0",
                    "stable-diffusion-v1-6",
                    "stable-diffusion-v1-5",
                    "stable-diffusion-v2-1",
                ]
                
                for model_name in models:
                    try:
                        print(f"🚀 Trying model: {model_name}")
                        api_url = f"https://api.stability.ai/v1/generation/{model_name}/text-to-image"
                        headers = {"Authorization": f"Bearer {api_key}"}
                        payload = {
                            "text_prompts": [{"text": req.prompt}],
                            "cfg_scale": 7,
                            "steps": 30,
                            "width": 1024,
                            "height": 1024,
                            "samples": 1
                        }
                        
                        response = requests.post(api_url, headers=headers, json=payload, timeout=60)
                        print(f"Model {model_name} response status: {response.status_code}")
                        
                        if response.status_code == 200:
                            response_data = response.json()
                            if "artifacts" in response_data and len(response_data["artifacts"]) > 0:
                                image_data = response_data["artifacts"][0]["base64"]
                                image_bytes = base64.b64decode(image_data)
                                
                                with open(image_path, "wb") as f:
                                    f.write(image_bytes)
                                print(f"Image generated successfully using {model_name}: {image_path}")
                                image_generated = True
                                break
                            else:
                                print(f"Model {model_name} returned no image data")
                                continue
                        elif response.status_code == 503:
                            print(f"Model {model_name} is loading, trying next model...")
                            continue
                        elif response.status_code == 500:
                            print(f"Model {model_name} has internal server error, trying next model...")
                            continue
                        else:
                            print(f"Model {model_name} failed with status {response.status_code}: {response.text}")
                            continue
                            
                    except Exception as e:
                        print(f"Model {model_name} error: {e}")
                        continue
                
                if not image_generated:
                    print("All Stable Diffusion models failed, but services are available")
                    print("This might be a temporary issue with specific models")
            else:
                print("Stability AI services are currently unavailable")
                print("Will retry automatically every 5 minutes")
                print("Creating enhanced placeholder image for now...")
        else:
            print("No STABILITY_API_KEY found in environment")
        
        if not image_generated:
            image_generated = generate_image_with_free_service(req.prompt, image_path)
        
        if not image_generated:
            create_placeholder_image(req.prompt, image_path)
            print("Using placeholder image as fallback")
            
    except Exception as e:
        print(f"Image generation error: {e}")
        create_placeholder_image(req.prompt, image_path)

    return {"text": text_output, "imagePath": str(image_path.name)}


def create_placeholder_image(prompt: str, image_path: Path):
    """Create a better-looking placeholder image with the prompt text"""
    width, height = 800, 600
    
    img = Image.new("RGB", (width, height))
    draw = ImageDraw.Draw(img)
    
    for y in range(height):
        r = int(30 + (y / height) * 50)  # Dark to lighter blue
        g = int(50 + (y / height) * 100)  # Dark to lighter green
        b = int(80 + (y / height) * 120)  # Dark to lighter blue
        draw.line([(0, y), (width, y)], fill=(r, g, b))
    
    try:
        try:
            font_large = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 32)
            font_medium = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 20)
            font_small = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 16)
        except:
            font_large = ImageFont.load_default()
            font_medium = ImageFont.load_default()
            font_small = ImageFont.load_default()
        
        title = "AI Generated Image"
        draw.text((width//2 - 150, 50), title, fill=(255, 255, 255), font=font_large)
        
        words = prompt.split()
        lines = []
        current_line = ""
        for word in words:
            if len(current_line + " " + word) < 60:
                current_line += (" " + word) if current_line else word
            else:
                lines.append(current_line)
                current_line = word
        if current_line:
            lines.append(current_line)
        
        y_offset = 120
        for line in lines[:5]:
            draw.text((50, y_offset), line, fill=(255, 255, 255), font=font_medium)
            y_offset += 30
        
        status_msg = "Image generation service temporarily unavailable"
        draw.text((width//2 - 200, height - 100), status_msg, fill=(255, 200, 100), font=font_medium)
        
        draw.rectangle([(20, 20), (width-20, height-20)], outline=(255, 255, 255), width=3)
        
    except Exception as e:
        print(f"Error creating enhanced placeholder: {e}")
        draw.text((20, 20), f"Prompt: {prompt[:100]}", fill=(255, 255, 255))
    
    img.save(image_path)
    print(f"Created enhanced placeholder image: {image_path}")


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8000))
    uvicorn.run(app, host="0.0.0.0", port=port)