# 从报错找到原因

在同一笔转账里试三次改动，每次只破坏一条规则。修好一处就重新编译，确认恢复正常后再试下一处。

## 先拿到一次正确结果 {#baseline}

先保存自己的草稿，再打开[代币示例](/playground/?example=token)。找到 `transfer_token`。用原始文件编译时，「动作」里有 `mint_with_authority`、`transfer_token`、`burn` 和 `merge` 四项。

想在终端里复现，就把 `examples/token` 连同清单和锁文件复制到临时目录。在副本里修改 `src/main.cell`。每改一次，都在副本的包目录里运行同一条命令。

~~~bash
cellc check --target-profile ckb --json
~~~

失败时先看 `diagnostics[0].message`、`file` 和 `range.start`。有些诊断的 `code` 是空值，文件名和起始位置仍能帮你定位。试写区和本机副本显示的文件名会有区别。

## 少了语句结尾的分号 {#semicolon}

删掉 `consume token;` 最后的分号。报错里会出现 `end this statement or policy clause`，提示语句末尾缺少分号。先看 `create` 前一行的末尾。换行本身不能结束一条语句。

恢复 `consume token;`。末尾的 `create … with_lock(to)` 保持原样。可以对照[块末尾的表达式](/docs/language/#calls)，看看什么时候要保留返回值。

## 字段存在，类型却对不上 {#type}

把 `amount: token.amount,` 换成 `amount: token.symbol,`。两个字段都存在，编译器却会报 `expected U64, found Array(U8, 8)`。数量和符号都占 8 个字节，含义不同，不能互换。

切到「类型」查看 `Token`。把数量一行改回 `amount: token.amount,`，保留下一行的 `symbol: token.symbol,`。

## 同一枚输入花了两次 {#twice}

紧接着 `consume token;` 再写一遍同样的语句。报错里会出现 `disposed of twice`。高亮的是第二次使用，沿着这条路径往前找第一次。删掉重复的一行，重新编译。

如果问题出现在分支里，把每条成功路径从头走到汇合处。分支里的语句可能已经消费了这枚输入，汇合后的公共语句又消费了一次。可以对照[资源的生命周期](/docs/resources/#lifecycle)。

## 编译成功后还有检查失败 {#after}

| 最先失败的步骤 | 从哪里查起 |
| --- | --- |
| 冻结依赖检查 | [调整依赖图之前](/docs/packages/#lock)，先核对清单、锁文件和本地依赖。 |
| 源码验证 | 对照[构建当时的源码](/docs/verification/#changed-source)。哪怕只加一条注释，字节也变了。 |
| 场景执行 | 比较[预期与实际结果](/docs/artifacts/#wrong-result)，看清场景到底读了哪个文件。 |
| Fiber 资产选择 | 查[选中的类型和不变量](/docs/fiber/#report)。有多个合格类型时要指明选哪一个。 |
