# 发布与核验软件包

源码库回答“怎么引用”，编译产物回答“运行哪一份程序”，部署记录回答“链上到哪里找”。发布前先想清楚使用者需要哪一项。

## 核对发布坐标 {#prepare}

在包目录里检查命名空间、名称、版本和文件清单。名称长度为 1 到 64，用小写字母和数字，中间可以用下划线或连字符。请求授权前先预演。要预览可部署的产物，另外指定产物清单。

~~~bash
cellc package verify --json
cellc publish --dry-run
cellc publish --artifact-manifest Artifact.toml --dry-run --json
~~~

## 第一次发布 {#authorise}

`cellc publish --authorise` 会为这次发布坐标打开钱包授权页。确认后会继续发布。委托签名密钥留在本机系统钥匙串里。终端没有浏览器可以用 `--no-open`。如果命令等待超时，先看会话状态，审批可能已经完成。

## 发布记录说明什么 {#evidence}

哈希能固定一份字节。可复现构建还要有独立报告，对齐源码、工具链和产物。部署记录需要对应网络上仍然有效的代码 Cell。链上承诺还需要匹配的承诺 Cell。花掉其中一枚可能改变当前状态，历史证据仍保留。

注册表彻底清完被拒快照后，其他命名空间才能重新使用释放的空间。已清理的旧版本不能再读取。清理中途停下的工作要先做完。

## 选择读取方式 {#consume}

依赖源码时用 `cellc install`。使用可执行程序时，要获取并核验产物包和回执。固定依赖前选定具体版本。需要 Lock 接口时，参阅 [LS-IDL](/docs/ls-idl/)。

~~~bash
cellc artifact fetch acme/vault-lock@1.0.0 --output vault-lock.bundle.json
cellc artifact verify --bundle vault-lock.bundle.json --receipt vault-lock.bundle.json.receipt.json
~~~

## 分清两个网络 {#networks}

[正式注册表](/registry/)使用主网证据。Pudge 测试使用[独立沙盒](https://testnet.registry.cellscript.dev/registry)，记录、授权和服务密钥分别管理。测试网部署无法证明主网地址。
