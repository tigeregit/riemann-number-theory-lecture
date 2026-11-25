module

public import Mathlib
import Riemann.EulerProduct
import Riemann.PrimeCounting

/-!
# 第七章：有限几何和、素数计数与 PNT 的陈述（网页 §7.2、§7.4）

本文件把教程里四条真实文件串起来：有限几何和（EulerProduct.lean）、
pi(n) <= n（PrimeCounting.lean）、以及素数定理的完整形式化陈述。
最后把几何和恒等式搬到复数上，作为附录 B 第 3 题的解答。
-/

open scoped BigOperators Nat.Prime
open Filter Asymptotics

namespace Riemann.Chapter7

#check Nat.primeCounting
#check Nat.monotone_primeCounting
#check Nat.isEquivalent_primeCounting

/-- 网页 §7.2 的几何和恒等式：直接引用本项目的 EulerProduct.lean。 -/
theorem geom_sum_mul (x : ℚ) (n : ℕ) :
    (∑ k ∈ Finset.range n, x ^ k) * (1 - x) = 1 - x ^ n :=
  Riemann.geom_sum_mul x n

/-- 网页 §7.4：pi(n) <= n，引用本项目的 PrimeCounting.lean。 -/
theorem primeCounting_le_self (n : ℕ) : π n ≤ n :=
  Riemann.primeCounting_le n

/-- 计算验证：不超过 100 的素数有 25 个。 -/
example : π 100 = 25 := by native_decide

/-- 素数定理的完整形式化陈述（mathlib 已证，见 WeakPNT.lean）。 -/
theorem prime_number_theorem :
    (fun x : ℝ => (π ⌊x⌋₊ : ℝ)) ~[atTop] (fun x : ℝ => x / Real.log x) :=
  Nat.isEquivalent_primeCounting

/-- 把几何和恒等式搬到复数上：induction + sum_range_succ + ring，
    和有理数情形逐字相同（附录 B 第 3 题）。 -/
theorem geom_sum_mul_complex (z : ℂ) (n : ℕ) :
    (∑ k ∈ Finset.range n, z ^ k) * (1 - z) = 1 - z ^ n := by
  induction n with
  | zero => simp
  | succ n ih =>
      rw [Finset.sum_range_succ, add_mul, ih]
      ring

end Riemann.Chapter7
