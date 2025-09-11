# FMS-PC Git 同步工具 PowerShell 版本
# 编码：UTF-8

param(
    [string]$Action = "",
    [string]$Message = ""
)

# 设置控制台编码
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8

# 颜色输出函数
function Write-ColorText {
    param(
        [string]$Text,
        [string]$Color = "White"
    )
    Write-Host $Text -ForegroundColor $Color
}

function Write-Header {
    param([string]$Title)
    Write-Host ""
    Write-ColorText "========================================" "Cyan"
    Write-ColorText "    $Title" "Yellow"
    Write-ColorText "========================================" "Cyan"
    Write-Host ""
}

function Write-Step {
    param([string]$Step)
    Write-ColorText "[步骤] $Step" "Green"
}

function Write-Success {
    param([string]$Message)
    Write-ColorText "✅ $Message" "Green"
}

function Write-Warning {
    param([string]$Message)
    Write-ColorText "⚠️  $Message" "Yellow"
}

function Write-Error {
    param([string]$Message)
    Write-ColorText "❌ $Message" "Red"
}

# 检查是否在Git仓库中
function Test-GitRepository {
    try {
        git rev-parse --git-dir | Out-Null
        return $true
    }
    catch {
        Write-Error "当前目录不是Git仓库"
        return $false
    }
}

# 全量更新本地代码
function Update-LocalCode {
    Write-Header "全量更新本地代码"
    
    if (-not (Test-GitRepository)) {
        return
    }

    try {
        Write-Step "检查当前分支..."
        $currentBranch = git branch --show-current
        Write-Host "当前分支: $currentBranch"
        Write-Host ""

        Write-Step "暂存当前修改..."
        $stashMessage = "自动暂存 - $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')"
        git stash push -m $stashMessage
        if ($LASTEXITCODE -ne 0) {
            Write-Warning "没有需要暂存的修改"
        }
        Write-Host ""

        Write-Step "从远程获取最新代码..."
        git fetch origin
        if ($LASTEXITCODE -ne 0) {
            Write-Error "获取远程代码失败，请检查网络连接"
            return
        }
        Write-Host ""

        Write-Step "强制重置到远程主分支..."
        git reset --hard origin/main
        if ($LASTEXITCODE -ne 0) {
            Write-Warning "重置到main分支失败，尝试master分支..."
            git reset --hard origin/master
            if ($LASTEXITCODE -ne 0) {
                Write-Error "重置失败，请手动处理"
                return
            }
        }
        Write-Host ""

        Write-Step "清理未跟踪的文件..."
        git clean -fd
        Write-Host ""

        Write-Success "全量更新完成！"
        Write-Host ""

        $restore = Read-Host "是否需要恢复之前暂存的修改？(y/n)"
        if ($restore -eq "y" -or $restore -eq "Y") {
            Write-Step "正在恢复暂存的修改..."
            git stash pop
            if ($LASTEXITCODE -ne 0) {
                Write-Warning "恢复暂存时有冲突，请手动解决"
            } else {
                Write-Success "暂存内容已恢复"
            }
        }
    }
    catch {
        Write-Error "更新过程中出现错误: $($_.Exception.Message)"
    }
}

# 提交本地修改
function Push-LocalChanges {
    param([string]$CommitMessage = "")
    
    Write-Header "提交本地修改到远程仓库"
    
    if (-not (Test-GitRepository)) {
        return
    }

    try {
        Write-Step "检查当前状态..."
        git status
        Write-Host ""

        Write-ColorText "当前有以下修改：" "Yellow"
        $changes = git status --porcelain
        if (-not $changes) {
            Write-Warning "没有需要提交的修改"
            return
        }
        
        Write-Host $changes
        Write-Host ""

        if (-not $CommitMessage) {
            $confirm = Read-Host "确认要提交这些修改吗？(y/n)"
            if ($confirm -ne "y" -and $confirm -ne "Y") {
                Write-Warning "取消提交操作"
                return
            }

            $CommitMessage = Read-Host "请输入提交信息"
            if (-not $CommitMessage) {
                $CommitMessage = "更新代码 - $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')"
                Write-ColorText "使用默认提交信息：$CommitMessage" "Yellow"
            }
        }
        Write-Host ""

        Write-Step "添加所有修改的文件..."
        git add .
        if ($LASTEXITCODE -ne 0) {
            Write-Error "添加文件失败"
            return
        }
        Write-Host ""

        Write-Step "创建提交..."
        $fullCommitMessage = @"
$CommitMessage

🤖 Generated with Claude Code

Co-Authored-By: Claude <noreply@anthropic.com>
"@
        
        git commit -m $fullCommitMessage
        if ($LASTEXITCODE -ne 0) {
            Write-Error "提交失败，可能没有修改需要提交"
            return
        }
        Write-Host ""

        Write-Step "推送到远程仓库..."
        git push origin
        if ($LASTEXITCODE -ne 0) {
            Write-Warning "推送失败，尝试推送到main分支..."
            git push origin main
            if ($LASTEXITCODE -ne 0) {
                Write-Warning "推送到main失败，尝试推送到master分支..."
                git push origin master
                if ($LASTEXITCODE -ne 0) {
                    Write-Error "推送失败，请检查网络或权限"
                    return
                }
            }
        }
        Write-Host ""

        Write-Success "提交完成！"
    }
    catch {
        Write-Error "提交过程中出现错误: $($_.Exception.Message)"
    }
}

# 显示Git状态
function Show-GitStatus {
    Write-Header "当前Git状态"
    
    if (-not (Test-GitRepository)) {
        return
    }

    try {
        Write-ColorText "[当前分支]" "Yellow"
        $currentBranch = git branch --show-current
        Write-Host $currentBranch
        Write-Host ""

        Write-ColorText "[远程仓库]" "Yellow"
        git remote -v
        Write-Host ""

        Write-ColorText "[工作区状态]" "Yellow"
        git status
        Write-Host ""

        Write-ColorText "[最近3次提交]" "Yellow"
        git log --oneline -3
        Write-Host ""
    }
    catch {
        Write-Error "获取Git状态失败: $($_.Exception.Message)"
    }
}

# 显示提交历史
function Show-GitLog {
    Write-Header "提交历史 (最近10次)"
    
    if (-not (Test-GitRepository)) {
        return
    }

    try {
        git log --oneline --graph --decorate -10
        Write-Host ""
    }
    catch {
        Write-Error "获取提交历史失败: $($_.Exception.Message)"
    }
}

# 主菜单
function Show-Menu {
    while ($true) {
        Write-Header "FMS-PC Git 同步工具"
        
        Write-Host "请选择操作："
        Write-ColorText "[1] 全量更新本地代码（强制从远程拉取）" "Cyan"
        Write-ColorText "[2] 提交本地修改到远程仓库" "Cyan"
        Write-ColorText "[3] 查看当前状态" "Cyan"
        Write-ColorText "[4] 查看提交历史" "Cyan"
        Write-ColorText "[5] 退出" "Cyan"
        Write-Host ""
        
        $choice = Read-Host "请输入选项 (1-5)"
        
        switch ($choice) {
            "1" { Update-LocalCode; Write-Host ""; Read-Host "按回车键继续" }
            "2" { Push-LocalChanges; Write-Host ""; Read-Host "按回车键继续" }
            "3" { Show-GitStatus; Write-Host ""; Read-Host "按回车键继续" }
            "4" { Show-GitLog; Write-Host ""; Read-Host "按回车键继续" }
            "5" { 
                Write-ColorText "感谢使用 FMS-PC Git 同步工具！" "Green"
                return 
            }
            default { 
                Write-Warning "无效选项，请重新选择"
                Start-Sleep 1
            }
        }
        
        Clear-Host
    }
}

# 主程序入口
if ($Action) {
    switch ($Action.ToLower()) {
        "pull" { Update-LocalCode }
        "push" { Push-LocalChanges -CommitMessage $Message }
        "status" { Show-GitStatus }
        "log" { Show-GitLog }
        default { 
            Write-Error "无效的操作参数：$Action"
            Write-Host "支持的操作：pull, push, status, log"
        }
    }
} else {
    Show-Menu
}