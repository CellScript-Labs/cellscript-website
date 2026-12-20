# 编辑器和语言服务

同一份文件命令行能编译，VS Code 却满屏报错，先确认编辑器启动的编译器和终端里用的是不是同一份。

## 配对工具版本 {#source-contract-pairing}

在终端跑下面两条命令。语言服务初始化时也会报告源码约定。逐项比较版次、语义、Unicode 表和文件大小限制。当前使用 Unicode 17.0.0 标识符表，每份源码最多 1,048,576 字节。

~~~bash
cellc --version
cellc language-contract --json
~~~

## 在动作里读代码 {#lsp-capabilities}

悬停看变量的角色和类型，点进字段声明，重命名前先找引用。签名帮助和参数提示能显示位置实参的顺序，私有函数还可以补全参数名。重命名按解析后的符号处理，接受前先看跨文件预览。

## 构建扩展 {#vs-code-extension}

从仓库根目录初始化编辑器子模块，再打包。扩展目录为空时先检查这一步。使用其他编辑器时，通过标准输入输出启动 `cellc --lsp`。

~~~bash
git submodule update --init editors/vscode-cellscript
cd editors/vscode-cellscript
npm install
npm run validate
npm run package
~~~

## 用项目的编译器排版 {#formatting}

先运行 `cellc fmt --check`。正式执行 `cellc fmt` 后复查差异，尤其留意多行表达式旁的注释。`cellc doc --json` 能把包文档交给其他工具读取。[浏览器编辑器](/docs/playground/)用的是单独构建的编译器，提供其中一部分导航功能。
