@echo off
echo ========================================
echo Quick Push Local Changes (Fixed)
echo ========================================

echo Checking for changes...
git status --porcelain > temp_status.txt
for /f %%i in ("temp_status.txt") do set size=%%~zi
del temp_status.txt 2>nul

if %size%==0 (
    echo No changes to commit, working tree clean
    pause
    exit /b
)

echo Current changes:
git status --porcelain

echo.
set /p commit_msg="Enter commit message (leave empty for default): "
if "%commit_msg%"=="" set "commit_msg=Update code - %date% %time%"

echo.
echo Adding all changes...
git add .

echo Creating commit...
git commit -m "%commit_msg%" -m "" -m "Generated with Claude Code" -m "Co-Authored-By: Claude <noreply@anthropic.com>"
if errorlevel 1 (
    echo Commit failed
    pause
    exit /b
)

echo Pushing to remote repository...
git push origin
if errorlevel 1 (
    git push origin main
    if errorlevel 1 (
        git push origin master
        if errorlevel 1 (
            echo Push failed, check network or permissions
            pause
            exit /b
        )
    )
)

echo Success! Commit completed.
pause