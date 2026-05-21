"""
preprocessing.py
----------------
This module handles all image preparation BEFORE the AI models see it.

Raw satellite images straight from the satellite are messy:
- They have sensor noise (random speckles)
- Different images have different brightness levels
- The size varies (some are 4000x4000, some are 256x256)
- Contrast can be poor in foggy or hazy conditions

This module fixes all of that so the AI always gets clean,
consistent, standardized input — which dramatically improves accuracy.

Think of it like washing vegetables before cooking:
you CAN cook dirty vegetables, but the result is much worse.
"""

import numpy as np
from PIL import Image, ImageFilter, ImageEnhance
import io
import os


# ─────────────────────────────────────────────────────────────
# STEP 1: LOAD IMAGE
# ─────────────────────────────────────────────────────────────

def load_image(file_path: str) -> Image.Image:
    """
    Load a satellite image from disk.
    
    Supports: PNG, JPG, TIFF, GeoTIFF
    Always converts to RGB (3 color channels: Red, Green, Blue)
    
    Why RGB? Our neural networks are designed for 3-channel input.
    Some satellite images have more bands (like infrared) but we
    use RGB for this version.
    
    Args:
        file_path: Full path to the image file
        
    Returns:
        PIL Image object in RGB format
    """
    try:
        img = Image.open(file_path)
        
        # Convert to RGB regardless of original format
        # RGBA = has transparency channel → strip it
        # L = grayscale → convert to color
        # P = palette mode → convert to color
        if img.mode != 'RGB':
            img = img.convert('RGB')
            
        return img
    
    except Exception as e:
        raise ValueError(f"Could not load image from {file_path}. Error: {str(e)}")


# ─────────────────────────────────────────────────────────────
# STEP 2: RESIZE
# ─────────────────────────────────────────────────────────────

def resize_image(img: Image.Image, target_size: int = 512) -> Image.Image:
    """
    Resize image to a standard square size.
    
    WHY WE RESIZE:
    Neural networks need fixed-size input. If you feed a 4000x3000
    image directly, the network would need different architecture
    for every possible size. By standardizing to 512x512, the
    network always sees the same dimensions.
    
    512x512 is chosen because:
    - Big enough to preserve important details
    - Small enough to process in reasonable time
    - Power of 2, which is efficient for GPU computation
    
    We use LANCZOS resampling — it's the highest quality algorithm
    for downscaling. It prevents the jagged edges you get with
    simpler methods like nearest-neighbor.
    
    Args:
        img: PIL Image object
        target_size: Final size (both width and height)
        
    Returns:
        Resized PIL Image (target_size × target_size)
    """
    return img.resize(
        (target_size, target_size),
        Image.Resampling.LANCZOS
    )


# ─────────────────────────────────────────────────────────────
# STEP 3: DENOISING
# ─────────────────────────────────────────────────────────────

def denoise_image(img: Image.Image, radius: float = 1.0) -> Image.Image:
    """
    Remove noise from the satellite image using Gaussian filtering.
    
    WHY WE DENOISE:
    Satellite sensors are not perfect. They introduce random noise —
    think of it like "grain" in an old photograph. This noise is
    mathematically random, meaning it does not represent real
    features of the land. If we don't remove it, the AI might
    try to learn from this noise and produce worse predictions.
    
    HOW GAUSSIAN FILTERING WORKS:
    Imagine looking at each pixel and asking: "What color should
    this pixel realistically be, given what its neighbors look like?"
    The Gaussian filter replaces each pixel with a weighted average
    of itself and its neighbors. Pixels closer to the center get
    more weight. Pixels farther away get less weight. The pattern
    of weights follows the Gaussian (bell curve) distribution.
    
    The result: random speckles get smoothed out while large-scale
    features (rivers, forests, roads) are preserved.
    
    Args:
        img: PIL Image object
        radius: How strong the blur is. 1.0 is gentle. 2.0 is stronger.
        
    Returns:
        Denoised PIL Image
    """
    return img.filter(ImageFilter.GaussianBlur(radius=radius))


# ─────────────────────────────────────────────────────────────
# STEP 4: NORMALIZE
# ─────────────────────────────────────────────────────────────

def normalize_image(img: Image.Image) -> np.ndarray:
    """
    Convert pixel values from range [0, 255] to range [0.0, 1.0].
    
    WHY WE NORMALIZE:
    Raw images store pixel brightness as integers from 0 to 255.
    Neural networks work much better with small decimal numbers
    close to zero. This is because:
    
    1. Gradient descent (how AI learns) works better with small values
    2. It prevents certain neurons from being overwhelmed by large values
    3. Makes training faster and more stable
    4. All channels (R, G, B) end up on the same scale
    
    HOW IT WORKS:
    Simple division: new_value = original_value / 255.0
    
    Example:
        Original pixel: 128 (mid-gray)
        Normalized:     128 / 255 = 0.502
        
        Original pixel: 255 (white)
        Normalized:     255 / 255 = 1.0
        
        Original pixel: 0 (black)
        Normalized:     0 / 255 = 0.0
    
    Args:
        img: PIL Image object
        
    Returns:
        NumPy array of shape (Height, Width, 3) with values in [0, 1]
    """
    # Convert PIL Image to NumPy array
    arr = np.array(img, dtype=np.float32)
    
    # Divide by 255 to get values between 0 and 1
    arr = arr / 255.0
    
    return arr


# ─────────────────────────────────────────────────────────────
# STEP 5: CONTRAST ENHANCEMENT (CLAHE)
# ─────────────────────────────────────────────────────────────

def enhance_contrast(img: Image.Image, factor: float = 1.5) -> Image.Image:
    """
    Enhance the contrast of the satellite image.
    
    WHY WE ENHANCE CONTRAST:
    Many satellite images have low contrast — everything looks
    slightly washed out or gray. This makes it hard to distinguish
    between:
    - Clouds and snow
    - Water and shadow
    - Dense forest and sparse vegetation
    
    Better contrast = more visible features = better AI performance.
    
    HOW IT WORKS:
    We use PIL's ImageEnhance.Contrast.
    
    Factor meaning:
    - 1.0 = original image (no change)
    - 1.5 = 50% more contrast (recommended for satellite)
    - 2.0 = double contrast (may look unnatural)
    - 0.5 = less contrast (washed out)
    
    Args:
        img: PIL Image object
        factor: Contrast multiplier (1.5 recommended)
        
    Returns:
        Contrast-enhanced PIL Image
    """
    enhancer = ImageEnhance.Contrast(img)
    return enhancer.enhance(factor)


# ─────────────────────────────────────────────────────────────
# STEP 6: SHARPEN
# ─────────────────────────────────────────────────────────────

def sharpen_image(img: Image.Image, factor: float = 1.3) -> Image.Image:
    """
    Sharpen the image to make edges more defined.
    
    WHY WE SHARPEN:
    After resizing and denoising, images can look slightly soft/blurry.
    Sharpening brings back the crisp edges of features like:
    - Coastlines
    - Road networks
    - Field boundaries
    - Building outlines
    
    These sharp edges are important features that the CNN uses
    to understand what it is looking at.
    
    Args:
        img: PIL Image object
        factor: Sharpness multiplier. 1.0 = original. 1.3 = gently sharpened.
        
    Returns:
        Sharpened PIL Image
    """
    enhancer = ImageEnhance.Sharpness(img)
    return enhancer.enhance(factor)


# ─────────────────────────────────────────────────────────────
# MAIN PREPROCESSING PIPELINE
# ─────────────────────────────────────────────────────────────

def preprocess_satellite_image(
    file_path: str,
    target_size: int = 512,
    do_denoise: bool = True,
    do_enhance_contrast: bool = True,
    do_sharpen: bool = True
) -> dict:
    """
    Run the complete preprocessing pipeline on a satellite image.
    
    This function chains all the steps above in the correct order:
    Load → Resize → Denoise → Enhance Contrast → Sharpen → Normalize
    
    Args:
        file_path:           Path to the uploaded satellite image
        target_size:         Resize to this size (default 512)
        do_denoise:          Whether to apply Gaussian denoising
        do_enhance_contrast: Whether to apply contrast enhancement
        do_sharpen:          Whether to sharpen the image
        
    Returns:
        Dictionary containing:
        - 'preprocessed_array': NumPy array ready for AI model
        - 'preprocessed_image': PIL Image for saving/displaying
        - 'original_size':      Original (width, height) before resize
        - 'steps_applied':      List of preprocessing steps that ran
    """
    steps_applied = []
    
    # STEP 1: Load
    img = load_image(file_path)
    original_size = img.size   # Save original dimensions (width, height)
    steps_applied.append("Loaded image successfully")
    
    # STEP 2: Resize
    img = resize_image(img, target_size)
    steps_applied.append(f"Resized to {target_size}×{target_size}")
    
    # STEP 3: Denoise (optional)
    if do_denoise:
        img = denoise_image(img, radius=0.8)
        steps_applied.append("Applied Gaussian denoising (radius=0.8)")
    
    # STEP 4: Contrast enhancement (optional)
    if do_enhance_contrast:
        img = enhance_contrast(img, factor=1.4)
        steps_applied.append("Applied contrast enhancement (factor=1.4)")
    
    # STEP 5: Sharpen (optional)
    if do_sharpen:
        img = sharpen_image(img, factor=1.2)
        steps_applied.append("Applied sharpening (factor=1.2)")
    
    # STEP 6: Normalize to [0, 1]
    arr = normalize_image(img)
    steps_applied.append("Normalized pixel values to [0.0, 1.0]")
    
    return {
        "preprocessed_array": arr,
        "preprocessed_image": img,
        "original_size": original_size,
        "steps_applied": steps_applied
    }


# ─────────────────────────────────────────────────────────────
# UTILITY: SAVE IMAGE
# ─────────────────────────────────────────────────────────────

def save_image(img: Image.Image, output_path: str) -> str:
    """
    Save a PIL Image to disk.
    
    Args:
        img:         PIL Image to save
        output_path: Full file path including filename and extension
        
    Returns:
        The output_path that was saved to
    """
    # Make sure the directory exists
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    img.save(output_path)
    return output_path


def array_to_image(arr: np.ndarray) -> Image.Image:
    """
    Convert a NumPy array back to a PIL Image.
    
    The AI model outputs NumPy arrays. Before we can save
    or display them, we need to convert back to PIL format.
    
    Args:
        arr: NumPy array with values in [0, 1], shape (H, W, 3)
        
    Returns:
        PIL Image object
    """
    # Convert from [0, 1] back to [0, 255]
    arr_uint8 = (arr * 255).clip(0, 255).astype(np.uint8)
    return Image.fromarray(arr_uint8)