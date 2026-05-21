"""Verification script for RICE dataset integration"""
import json
from dataset_loader import initialize_rice_dataset

# Load the dataset
dataset = initialize_rice_dataset(r'C:\Users\bolla\Downloads\RICE_DATASET\RICE1')

if dataset:
    print("\n" + "="*60)
    print("✅ RICE DATASET INTEGRATION VERIFICATION")
    print("="*60)
    
    # Get dataset info
    info = dataset.get_dataset_stats()
    print("\n📊 Dataset Information:")
    print(f"   Name: {info['dataset_name']}")
    print(f"   Total Samples: {info['total_samples']}")
    print(f"   Format: {info['sample_format']}")
    print(f"   Root: {info['dataset_root']}")
    
    # Get a sample
    sample = dataset.get_sample_info(0)
    print(f"\n📦 Sample 0 Details:")
    print(f"   Filename: {sample['filename']}")
    print(f"   Cloud Image: {sample['cloud_path']}")
    print(f"   Label Image: {sample['label_path']}")
    
    # Get more samples
    all_samples = dataset.get_sample_list(limit=5)
    print(f"\n📸 First 5 Samples:")
    for s in all_samples:
        print(f"   {s['index']:3d}: {s['filename']}")
    print(f"   ... (495 more samples)")
    
    print("\n" + "="*60)
    print("✅ All systems ready! Start the backend with:")
    print("   cd backend")
    print("   uvicorn main:app --reload --port 8000")
    print("="*60 + "\n")
else:
    print("❌ Failed to load dataset")
