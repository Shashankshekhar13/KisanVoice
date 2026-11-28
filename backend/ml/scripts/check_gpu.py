"""Checks whether PyTorch is installed and whether a GPU is available."""
import platform

print("Python:", platform.python_version())
print("OS:", platform.platform())

try:
    import torch

    print("PyTorch:", torch.__version__)
    print("CUDA available:", torch.cuda.is_available())
    if torch.cuda.is_available():
        print("GPU:", torch.cuda.get_device_name(0))
    elif getattr(torch.backends, "mps", None) and torch.backends.mps.is_available():
        print("Apple MPS available")
    else:
        print("No GPU found. Training will run on CPU (use the tomato subset).")
except ImportError:
    print("PyTorch is not installed yet.")
