@echo off
setlocal enabledelayedexpansion

echo ========================================
echo     FMS-PC Git Sync Tool (Fixed)
echo ========================================
echo.

:menu
echo Please select an operation:
echo [1] Force update from remote (pull latest)
echo [2] Commit and push local changes
echo [3] Check current status
echo [4] Show commit history
echo [5] Exit
echo.
set /p choice="Enter option (1-5): "

if "%choice%"=="1" goto pull_update
if "%choice%"=="2" goto push_changes
if "%choice%"=="3" goto check_status
if "%choice%"=="4" goto show_log
if "%choice%"=="5" goto exit
echo Invalid option, please try again
echo.
goto menu

:pull_update
echo.
echo ========================================
echo Force updating local code...
echo ========================================
echo.

echo [Step 1] Checking current branch...
git branch --show-current
echo.

echo [Step 2] Stashing current changes...
git stash push -m "Auto stash - %date% %time%"
if errorlevel 1 (
    echo No changes to stash or stash failed
    echo.
)

echo [Step 3] Fetching from remote...
git fetch origin
if errorlevel 1 (
    echo Failed to fetch from remote, check network connection
    pause
    goto menu
)
echo.

echo [Step 4] Hard reset to remote main branch...
git reset --hard origin/main
if errorlevel 1 (
    echo Reset to main failed, trying master branch...
    git reset --hard origin/master
    if errorlevel 1 (
        echo Reset failed, please handle manually
        pause
        goto menu
    )
)
echo.

echo [Step 5] Cleaning untracked files...
git clean -fd
echo.

echo Success! Update completed.
echo.

echo Do you want to restore previously stashed changes?
set /p restore="Enter y to restore, any key to skip: "
if /i "%restore%"=="y" (
    echo Restoring stashed changes...
    git stash pop
    if errorlevel 1 (
        echo Warning: Conflicts found when restoring stash, resolve manually
    ) else (
        echo Success: Stashed changes restored
    )
)
echo.
pause
goto menu

:push_changes
echo.
echo ========================================
echo Committing local changes to remote...
echo ========================================
echo.

echo [Step 1] Checking current status...
git status
echo.

echo Checking if there are changes to commit...
git status --porcelain > temp_status.txt
if errorlevel 1 (
    echo Failed to get status
    del temp_status.txt 2>nul
    pause
    goto menu
)

for /f %%i in ("temp_status.txt") do set size=%%~zi
del temp_status.txt 2>nul

if %size%==0 (
    echo No changes to commit, working tree clean
    echo.
    pause
    goto menu
)

echo Current modifications:
git status --porcelain
echo.

set /p confirm="Confirm to commit these changes? (y/n): "
if /i not "%confirm%"=="y" (
    echo Commit cancelled
    echo.
    pause
    goto menu
)

echo.
echo [Step 2] Adding all modified files...
git add .
if errorlevel 1 (
    echo Failed to add files
    pause
    goto menu
)
echo.

echo [Step 3] Please enter commit message:
set /p commit_msg="Commit message: "
if "%commit_msg%"=="" (
    set "commit_msg=Update code - %date% %time%"
    echo Using default commit message: !commit_msg!
)
echo.

echo [Step 4] Creating commit...
git commit -m "%commit_msg%" -m "" -m "Generated with Claude Code" -m "Co-Authored-By: Claude <noreply@anthropic.com>"
if errorlevel 1 (
    echo Commit failed, maybe no changes to commit
    pause
    goto menu
)
echo.

echo [Step 5] Pushing to remote repository...
git push origin
if errorlevel 1 (
    echo Push failed, trying main branch...
    git push origin main
    if errorlevel 1 (
        echo Push to main failed, trying master branch...
        git push origin master
        if errorlevel 1 (
            echo Push failed, check network or permissions
            pause
            goto menu
        )
    )
)
echo.

echo Success! Commit completed.
echo.
pause
goto menu

:check_status
echo.
echo ========================================
echo Current Git Status
echo ========================================
echo.

echo [Current Branch]
git branch --show-current
echo.

echo [Remote Repository]
git remote -v
echo.

echo [Working Directory Status]
git status
echo.

echo [Recent 3 Commits]
git log --oneline -3
echo.

pause
goto menu

:show_log
echo.
echo ========================================
echo Commit History (Recent 10)
echo ========================================
echo.

git log --oneline --graph --decorate -10
echo.

pause
goto menu

:exit
echo.
echo Thank you for using FMS-PC Git Sync Tool!
echo.
pause
exit