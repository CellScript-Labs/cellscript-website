# 资源与 Cell 的去向

两枚币合成一枚，所有能成功的分支都要交代两枚输入的去向。即使第二枚刚好是零，也不能少写它的处理方式。

## 先读，再花 {#linear-values}

`input` 把一枚 Cell 交给动作处理。`read` 从依赖里读数据。`borrow` 临时借一个视图，借用结束后才能消费原值。下面假定已经定义了 `positive` 函数。

```cellscript
borrow token as view {
    require view.amount > 0;
    require positive(view);
}
consume token;
```

## 选对操作 {#lifecycle}

- `consume` 交代输入的去向。`create` 约束输出和它的 Lock。真正把输出放进交易的是钱包。
- `replace` 把后继与前身配成一对，分别交代数据、Lock、Type Script 和容量。
- `fresh` 和 `retire` 标出身份的起点和终点。终止时还要说明按什么条件排除不该存在的后继。
- `pool` 把多个输入和输出放在一起核对总量，允许金额在它们之间重新分配。

## 给状态变化起名字 {#flow}

下面这张状态图只看 `state` 字段。一条 `transition` 写一条边，触发它的动作还要核对数值和权限。可以对照[分期解锁示例](/playground/?example=vesting)。

```cellscript
flow GrantFlow for VestingGrant.state {
    Granted -> Claimable by unlock_grant;
    Claimable -> FullyClaimed by claim_vested;
}
```

## 同一个对象怎么延续 {#identity}

两个对象可能共用同一个 Type Script。资源自己还有身份时，要单独核对。即便后继保留了原 Type Script，它也可能写着另一个对象的编号。打开[身份示例](/playground/?example=identityLifecycle)，对比创建和销毁两个分支。

## 凭收据领取 {#receipts}

一张收据对应一项义务。兑现时要核对谁有权领、哪项输出付给他，以及怎样避免重复领取。批量处理还要检查件数上限和每一项的最终去向。两处都能读到同一枚 Cell，不代表可以花两次。
