# Spore 与 RGB++

这两个示例都用来核对身份。一次换一个字段，看哪些变化能被发现，哪些还得交给原协议检查。

## 追踪一枚 Spore {#spore}

`examples/ecosystem/spore-identity-adapter` 里的 Lock 取一项输入和一项输出，与选定的 Spore Type Script 对照。把部署、数据结构和 SDK 版本跟测试交易放在一起。换一个长得很像的 Type，身份检查就应该拒绝。内容与转移规则仍由 Spore 合约执行。

## 保持 RGB++ 绑定 {#rgbpp}

`examples/ecosystem/rgbpp-identity-adapter` 核对指定的 Rgbpp Lock 部署，要求 36 字节参数逐字节保留。先改最后一个字节，再把原参数配到另一个部署上。两次都应被拒绝。

SHA-256d 默克尔路径可以把叶子连到给定的根。比特币区块头链、确认数、承诺的布局和完整 RGB++ 交易规则都要另行验证。这个例子没有实现比特币 SPV 验证器。

## 复查时要留什么 {#reproduce}

留好脚本身份、确切的部署依赖、见证布局、构建器版本，以及成功和失败的交易。把失败位置与要测的规则对上。交易格式写错，提前失败了，就还没测到身份检查。
