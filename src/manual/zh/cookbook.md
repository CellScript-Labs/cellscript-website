# 常用写法

先看交易想改什么。下面每个例子都指出必须保留的东西，以及值得故意试错的地方。

## 整笔转出 {#transfer}

[代币合约](/playground/?example=token)同时复制数量和币种符号。试着只改符号，交易应当失败。谁有权花掉旧币，由输入的 Lock 判断。

~~~cellscript
action transfer_token(input token: Token, witness to: Address, output next_token: Token) {
    consume token;
    create next_token = Token {
        amount: token.amount,
        symbol: token.symbol,
    } with_lock(to)
}
~~~

## 按上限发行 {#issue}

在 `mint_with_authority` 里，先比较这次的发行量与剩余额度，再做加法。后继授权凭据必须保留币种和上限。分别测试最后一个允许发行的单位，以及超出上限的第一个单位。新资产需要持久身份时，还要写[创建策略](/playground/?example=ckbTypeIdCreate)。

## 清空还是关闭金库 {#close}

余额为零的金库日后还能再用，终止身份则会关掉金库。要保留金库，就写[替换关系](/docs/actions/#replace)，按要求保留持有人和 Lock。测试关闭时，试着再加一个偷偷沿用旧身份的输出。

## 核实花费人 {#lock}

从正在执行的脚本参数读取预期持有人。见证里可以填任何人的名字，真正要核对的是指定验证程序对约定消息和签名的检查结果。查找依赖要限制范围，钉住预期数据哈希。使用 BIP340 时先绑定确切的验证程序。

## 检查一条短 Merkle 路径 {#merkle}

Merkle 路径把叶子和根关联起来。根从哪里来，得另行核实。仅凭算出的哈希相同，无法判断另一条链上的交易是否已经确认。参见 [RGB++ 示例](/docs/interop/#rgbpp)。

~~~cellscript
ckb::require_sha256d_merkle_root(
    leaf, siblings, 12, leaf_index, expected_root,
)
~~~

## 把几个动作接起来 {#plan}

本页收录的是合约写法。要把几个具名动作排成一笔交易，请看 [Recipe](/docs/recipe/)。先读十个工作单位拆成两份的例子，再改动一个端点，看看为什么区间重叠时计划必须失败。
