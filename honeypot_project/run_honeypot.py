import os
import sys

if __name__ == "__main__":
    os.chdir(r"C:\Users\dhial\honeypot_project")
    sys.argv = ["-m", "uvicorn", "main:app", "--host", "0.0.0.0", "--port", "80"]
    from uvicorn import main
    main.main()