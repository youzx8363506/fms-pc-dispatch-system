@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

echo ========================================
echo     FMS-PC Git 同步工具
echo ========================================
echo.

:menu
echo 请选择操作：
echo [1] 全量更新本地代码（强制从远程拉取）
echo [2] 提交本地修改到远程仓库
echo [3] 查看当前状态
echo [4] 查看提交历史
echo [5] 退出
echo.
set /p choice="请输入选项 (1-5): "

if "%choice%"=="1" goto pull_update
if "%choice%"=="2" goto push_changes
if "%choice%"=="3" goto check_status
if "%choice%"=="4" goto show_log
if "%choice%"=="5" goto exit
echo 无效选项，请重新选择
echo.
goto menu

:pull_update
echo.
echo ========================================
echo 正在全量更新本地代码...
echo ========================================
echo.

echo [步骤1] 检查当前分支...
git branch --show-current
echo.

echo [步骤2] 暂存当前修改...
git stash push -m "自动暂存 - %date% %time%"
if errorlevel 1 (
    echo 暂存失败，请检查Git状态
    pause
    goto menu
)
echo.

echo [步骤3] 从远程获取最新代码...
git fetch origin
if errorlevel 1 (
    echo 获取远程代码失败，请检查网络连接
    pause
    goto menu
)
echo.

echo [步骤4] 强制重置到远程主分支...
git reset --hard origin/main
if errorlevel 1 (
    echo 重置失败，尝试重置到master分支...
    git reset --hard origin/master
    if errorlevel 1 (
        echo 重置失败，请手动处理
        pause
        goto menu
    )
)
echo.

echo [步骤5] 清理未跟踪的文件...
git clean -fd
echo.

echo ? 全量更新完成！
echo.

echo 是否需要恢复之前暂存的修改？
set /p restore="输入 y 恢复，任意键跳过: "
if /i "%restore%"=="y" (
    echo 正在恢复暂存的修改...
    git stash pop
    if errorlevel 1 (
        echo ??  恢复暂存时有冲突，请手动解决
    ) else (
        echo ? 暂存内容已恢复
    )
)
echo.
pause
goto menu

:push_changes
echo.
echo ========================================
echo 正在提交本地修改到远程仓库...
echo ========================================
echo.

echo [步骤1] 检查当前状态...
git status
echo.

echo 当前有以下修改：
git status --porcelain
if errorlevel 1 (
    echo 获取状态失败
    pause
    goto menu
)
echo.

set /p confirm="确认要提交这些修改吗？(y/n): "
if /i not "%confirm%"=="y" (
    echo 取消提交操作
    echo.
    pause
    goto menu
)

echo.
echo [步骤2] 添加所有修改的文件...
git add .
if errorlevel 1 (
    echo 添加文件失败
    pause
    goto menu
)
echo.

echo [步骤3] 请输入提交信息：
set /p commit_msg="提交信息: "
if "%commit_msg%"=="" (
    set "commit_msg=更新代码 - %date% %time%"
    echo 使用默认提交信息：!commit_msg!
)
echo.

echo [步骤4] 创建提交...
git commit -m "%commit_msg%

?? Generated with Claude Code
Co-Authored-By: Claude <noreply@anthropic.com>"
if errorlevel 1 (
    echo 提交失败，可能没有修改需要提交
    pause
    goto menu
)
echo.

echo [步骤5] 推送到远程仓库...
git push origin
if errorlevel 1 (
    echo 推送失败，尝试推送到main分支...
    git push origin main
    if errorlevel 1 (
        echo 推送到main失败，尝试推送到master分支...
        git push origin master
        if errorlevel 1 (
            echo ? 推送失败，请检查网络或权限
            pause
            goto menu
        )
    )
)
echo.

echo ? 提交完成！
echo.
pause
goto menu

:check_status
echo.
echo ========================================
echo 当前Git状态
echo ========================================
echo.

echo [当前分支]
git branch --show-current
echo.

echo [远程仓库]
git remote -v
echo.

echo [工作区状态]
git status
echo.

echo [最近3次提交]
git log --oneline -3
echo.

pause
goto menu

:show_log
echo.
echo ========================================
echo 提交历史 (最近10次)
echo ========================================
echo.

git log --oneline --graph --decorate -10
echo.

pause
goto menu

:exit
echo.
echo 感谢使用 FMS-PC Git 同步工具！
echo.
pause
exit

:error_handler
echo.
echo ? 操作失败，请检查错误信息
echo.
pause
goto menu