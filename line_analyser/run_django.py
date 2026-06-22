import os
import sys

if __name__ == "__main__":
    os.chdir(r"C:\Users\dhial\line_analyser")
    sys.argv = ["manage.py", "runserver", "8000", "--noreload"]
    from django.core.management import execute_from_command_line
    execute_from_command_line(sys.argv)