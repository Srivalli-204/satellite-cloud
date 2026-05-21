"""
dataset_loader.py
-----------------
Module to handle loading and managing the RICE dataset.

RICE Dataset Structure:
    RICE/
    ├── cloud/          → Cloudy satellite images (RGB PNG files)
    └── label/          → Ground truth masks or labels (PNG files)

Each image has a corresponding label with the same filename.
This is a paired dataset for cloud detection/removal tasks.
"""

import os
from pathlib import Path
from typing import List, Dict, Tuple, Optional
import numpy as np
from PIL import Image


class RICEDataset:
    """Handler for the RICE (forestation/satellite) dataset."""
    
    def __init__(self, rice_root: str):
        """
        Initialize the RICE dataset loader.
        
        Args:
            rice_root: Root path to the RICE dataset directory
                      e.g., "C:/Users/.../RICE_DATASET/RICE1"
        """
        self.root = Path(rice_root)
        self.cloud_dir = self.root / "cloud"
        self.label_dir = self.root / "label"
        
        # Verify dataset structure
        if not self.cloud_dir.exists():
            raise ValueError(f"Cloud directory not found: {self.cloud_dir}")
        if not self.label_dir.exists():
            raise ValueError(f"Label directory not found: {self.label_dir}")
        
        # Load all available samples
        self.samples = self._load_sample_list()
        print(f"✅ RICE Dataset loaded: {len(self.samples)} samples found")
    
    def _load_sample_list(self) -> List[Dict]:
        """
        Scan the dataset directory and build a list of samples.
        
        Returns:
            List of dicts containing:
            - index: Sample ID (0-499 for typical RICE1)
            - cloud_path: Path to cloudy image
            - label_path: Path to label/mask
        """
        samples = []
        cloud_files = sorted(self.cloud_dir.glob("*.png"))
        
        for cloud_file in cloud_files:
            label_file = self.label_dir / cloud_file.name
            
            if label_file.exists():
                # Extract index from filename (e.g., "123.png" → 123)
                try:
                    idx = int(cloud_file.stem)
                except ValueError:
                    idx = len(samples)
                
                samples.append({
                    "index": idx,
                    "cloud_path": str(cloud_file),
                    "label_path": str(label_file),
                    "filename": cloud_file.name,
                })
        
        # Sort by index
        samples.sort(key=lambda x: x["index"])
        return samples
    
    def get_sample_count(self) -> int:
        """Get total number of samples in the dataset."""
        return len(self.samples)
    
    def get_sample_list(self, limit: Optional[int] = None) -> List[Dict]:
        """
        Get metadata for all samples or first N samples.
        
        Args:
            limit: Maximum number of samples to return (None = all)
            
        Returns:
            List of sample metadata dicts
        """
        if limit is None:
            return self.samples
        return self.samples[:limit]
    
    def get_sample_info(self, index: int) -> Optional[Dict]:
        """
        Get info about a specific sample by index.
        
        Args:
            index: Sample index (0-based)
            
        Returns:
            Sample metadata dict or None if not found
        """
        for sample in self.samples:
            if sample["index"] == index:
                return sample
        return None
    
    def load_sample_images(self, index: int) -> Tuple[Image.Image, Image.Image]:
        """
        Load both cloud and label images for a sample.
        
        Args:
            index: Sample index
            
        Returns:
            Tuple of (cloud_image, label_image)
        """
        sample = self.get_sample_info(index)
        if not sample:
            raise ValueError(f"Sample with index {index} not found")
        
        cloud_img = Image.open(sample["cloud_path"])
        label_img = Image.open(sample["label_path"])
        
        # Convert to RGB if needed
        if cloud_img.mode != 'RGB':
            cloud_img = cloud_img.convert('RGB')
        if label_img.mode != 'RGB':
            label_img = label_img.convert('RGB')
        
        return cloud_img, label_img
    
    def load_sample_arrays(self, index: int) -> Tuple[np.ndarray, np.ndarray]:
        """
        Load sample images as numpy arrays.
        
        Args:
            index: Sample index
            
        Returns:
            Tuple of (cloud_array, label_array) as uint8 numpy arrays
        """
        cloud_img, label_img = self.load_sample_images(index)
        return np.array(cloud_img), np.array(label_img)
    
    def get_dataset_stats(self) -> Dict:
        """
        Compute basic statistics about the dataset.
        
        Returns:
            Dict with dataset statistics
        """
        return {
            "total_samples": self.get_sample_count(),
            "dataset_root": str(self.root),
            "cloud_directory": str(self.cloud_dir),
            "label_directory": str(self.label_dir),
            "sample_format": "PNG (RGB)",
            "dataset_name": "RICE (forestation/rice fields dataset)",
        }


def initialize_rice_dataset(rice_root: str) -> Optional[RICEDataset]:
    """
    Initialize the RICE dataset with error handling.
    
    Args:
        rice_root: Path to RICE dataset root directory
        
    Returns:
        RICEDataset instance or None if initialization fails
    """
    try:
        if not os.path.exists(rice_root):
            print(f"⚠️  Rice dataset not found at: {rice_root}")
            return None
        
        dataset = RICEDataset(rice_root)
        return dataset
    
    except Exception as e:
        print(f"❌ Failed to initialize RICE dataset: {e}")
        return None
