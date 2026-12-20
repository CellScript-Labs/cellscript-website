# 读懂一次代币转账

A 打算把 25 枚 CELL 转给 B。签名前要回答两个问题。合约认可这项输出吗？这次调用符合 A 原来的付款要求吗？

## 找到三个角色 {#roles}

在[试写区打开 token.cell](/playground/?example=token)，切到「动作」并展开 `transfer_token`。本机的 `examples/token/src/main.cell` 也有这段声明。下面把三个参数分行排开。

~~~cellscript
pub action transfer_token(
    input token: Token,
    witness to: Address,
    output next_token: Token,
) {
    consume token;
    create next_token = Token {
        amount: token.amount,
        symbol: token.symbol,
    } with_lock(to)
}
~~~

| 参数 | 去哪里找 | 这笔付款里的值 |
| --- | --- | --- |
| `input token` | 交易要花掉的 Cell | A 的 Lock 下有 25 枚 CELL |
| `witness to` | 传给动作的见证参数 | B 的 Lock 哈希 |
| `output next_token` | 钱包拟创建的输出 | B 的 Lock 下有 25 枚 CELL |

这里用 CELL 简写 `symbol` 存的 8 个字节，用 A、B 代指 Lock 哈希。光看显示的币名无法确定资产身份，还要核对完整 Type Script。

## 从输出往回读 {#fields}

先看最后的 `with_lock(to)`。输出的 Lock 哈希必须等于见证里给的值。再往上看两条赋值。数量来自输入，符号的每个字节也都来自同一枚输入。调用方没有填写金额的参数。这个动作会转走该 Cell 里的全部代币。

`consume token;` 交代了原来那枚输入的去向。钱包组好输出，`create` 核对它。旧 Cell 被花掉，新 Cell 有自己的 OutPoint。可以对照 [CKB 的 Cell 模型](https://docs.nervos.org/docs/ckb-fundamentals/cell-model)理解这个过程。

## 想给自己留一枚怎么办 {#change}

直接把输出改成 24，过不了 `amount: token.amount` 这一关。如果要再给自己找零 1 枚，得换成拆分规则。两项输出各自归谁、符号是否一致、数量相加是否等于输入，都要检查。还要明确哪些 Cell 算在内，详见[组内不变量](/docs/invariants/#scopes)。

再看同一份源码里的反向操作 `merge`。9 枚和 16 枚想合成 25 枚，先要符号相同。`b.amount <= U64_MAX - a.amount` 在加法之前就检查了总和能否装进这个整数。

## 最后一步要问付款人 {#intent}

回到[转账练习](/docs/#first-transfer)，选「两处都改」。见证和输出都指向 C，彼此完全一致，钱却会转给别人。钱包应该拿最初付款请求里 B 的哈希核对最终 Lock。如果再从待签交易的见证里抄一遍地址，就发现不了问题。

输入的 Lock 还会单独检查这笔支出是否得到授权。钱包也要复核实际输入、找零、容量和手续费。接着[在本机编译](/docs/start/)，再到[生成的客户端里找一遍三个角色](/docs/start/#builder)。
