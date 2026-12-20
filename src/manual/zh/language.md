# 基本语法

每个源码文件从模块名开始。一个模块里可以定义普通值、描述链上资源，也可以写动作来核对一次变更。

## 一个完整的小例子 {#module-declaration}

入口要求余额大于零。输出数据和 Lock 的来源都写在参数里。包里的其他模块由源码目录和模块声明定位，用 `use path::Symbol;` 导入其中的声明。

~~~cellscript
module guide::vault;

resource Vault has store, create {
    balance: u64,
}

action open_vault(witness owner: Address, witness balance: u64, output vault: Vault) {
    require balance > 0;
    create vault = Vault { balance } with_lock(owner)
}
~~~

## 算之前先定宽度 {#scalar-and-fixed-types}

从 `u8` 到 `u128` 都是无符号整数。上下文要求 `i32` 时可以写负十进制数。显式转换会检查目标范围，256 转成 `u8` 就会失败。把 `u128` 的价格缩到较小类型时，高位也得检查。

32 个字节写作 `[u8; 32]`。支持常量的长度和集合上限可以用具名无符号常量。标识符采用 Unicode 17.0.0，字符串和字节串的转义规则分开处理。

## 给实参标名字 {#calls}

`difference(total_in, total_out)` 和 `difference(received: total_in, spent: total_out)` 调用的是同一个私有函数。要么全部标名字，要么全不标，顺序都跟声明一致。末尾的表达式返回结果，加了分号就丢弃这个值。

~~~cellscript
private fn difference(received: u128, spent: u128) -> u128 {
    require received >= spent;
    received - spent
}
~~~

## 构造、解构和更新记录 {#structs}

用 `new` 构造普通值。解构时，`reserve_b: quote` 把字段绑定为局部名字，末尾的 `..` 略过没用的字段。更新记录时把原值放在最前面，没改的字段沿用旧值，原记录仍然保留。

~~~cellscript
let PoolBalances { reserve_a, reserve_b: quote, .. } = balances;
let expected = new PoolBalances {
    ..balances,
    reserve_a: reserve_a + deposit,
};
~~~

## 先检查，再做减法 {#conditions}

`and` 遇到假就停，`or` 遇到真就停。把边界条件放在左边，余额不足时就不会执行后面的减法。块内也按这个顺序求值。每个 `require` 写一个条件，逗号后可以加错误消息。

~~~cellscript
require and {
    available >= spent,
    available - spent >= minimum,
};
~~~

## 区分局部值和 Cell {#values}

`struct` 表示普通值，`resource` 可以存进 Cell，`shared` 描述共享状态，`receipt` 能表达日后兑付的凭据。接下来可以看[创建、替换和终止](/docs/resources/)。枚举载荷、带类型的向量和显式 `::<T>` 调用见[泛型](/docs/generics/)。
