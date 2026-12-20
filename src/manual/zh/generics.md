# 泛型与接口

两条记录即使字节完全相同，也可能代表不同资产。从一对普通值入手，看看类型身份怎样一路保留到接口和构建结果里。

## 定长值对 {#fixed}

`fixed_value` 约束类型参数。新记录保留原字段类型，只把左右两个值对调。调用时显式给出类型，写成 `swap::<u64>(pair)`。

~~~cellscript
module tutorial::pairs;

public struct Pair<T: fixed_value> {
    left: T,
    right: T,
}

public fn swap<T: fixed_value>(pair: Pair<T>) -> Pair<T> {
    new Pair<T> { left: pair.right, right: pair.left, }
}
~~~

## 两种结果都要接住 {#option}

用 `match` 把每种情况写清楚。如果一种情况就该失败、成功后只想取出载荷，可以用 `require let`。循环里 `break` 退出，`continue` 跳过本轮剩下的语句。执行次数仍然受上限约束。

~~~cellscript
public fn unwrap_or_zero(value: Option<u64>) -> u64 {
    match value {
        Option::Some(inner) => { inner },
        Option::None => { 0 },
    }
}
~~~

## 追踪类型身份 {#identity}

嵌套记录保留声明它的模板和解析后的实参。全名和别名可以指向同一个类型。另一个模块独立声明的类型，即便字段排得一样，也保留自己的身份。幻影参数能区分币种，同时不增加存储字节。

## 比较公开接口 {#compare}

先保存已知版本的接口。拿候选版本与这份文件比较，依次查函数签名、泛型约束、字段布局和实际生成的具体类型。

```bash
cellc interface .
cellc interface . --json
cellc interface . --output target/current.interface.json
cellc interface-diff \
  --old target/released.interface.json \
  --new . \
  --json
```

## 核对字段变化 {#schema}

当替换动作使用 `same except` 时，加一个字段就会改变需要保留的内容。换成实际的包目录和角色名，生成一份审查计划。先看清每个新增字段的处理方法，再决定是否接受。

```bash
cellc schema-ack \
  --old ./token-v1 \
  --new ./token-v2 \
  --action transfer \
  --before token \
  --after next \
  --output target/token-schema-plan.json
```
