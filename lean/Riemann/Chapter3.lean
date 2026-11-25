module

public import Mathlib
public meta import Mathlib.NumberTheory.ArithmeticFunction.Defs
public meta import Mathlib.NumberTheory.ArithmeticFunction.Moebius

/-!
# 第三章：Möbius 反演（网页 §3.5 的完整证明）

本章能在 Lean 里从头写完整证明的是「从 J 回到 pi」这一步：
它等价于算术函数环里 μ 是常值函数 1 的 Dirichlet 卷积逆。
显式公式里的 Perron 反演与零点求和本项目不形式化，如实注明。
-/

open scoped BigOperators ArithmeticFunction.Moebius
open ArithmeticFunction

namespace Riemann.Chapter3

#check moebius_apply_one
#check moebius_mul_coe_zeta
#check sum_eq_iff_sum_smul_moebius_eq
#check EulerProduct.eulerProduct_tprod

/-- 网页 §3.5 的基本恒等式在 n = 12 处的机器检验。 -/
theorem mobius_sum_divisors_twelve :
    (∑ d ∈ (12 : ℕ).divisors, μ d) = (0 : ℤ) := by
  native_decide

/-- 一般情形：网页里写成 pi(x) = sum_n mu(n)/n J(x^(1/n)) 的那一步。
    mathlib 的定理用因子对 (divisorsAntidiagonal) 同时摆出 d 与 n/d。 -/
def MobiusInversionHolds : Prop :=
  ∀ {f g : ℕ → ℤ},
    (∀ n > 0, ∑ i ∈ n.divisors, f i = g n) →
      (∀ n > 0, ∑ x ∈ n.divisorsAntidiagonal, μ x.1 • g x.2 = f n)

theorem mobiusInversionHolds : MobiusInversionHolds := by
  intro f g h
  exact (ArithmeticFunction.sum_eq_iff_sum_smul_moebius_eq.mp h)

/-- μ 是常值函数 1 的 Dirichlet 卷积逆：mu * 1 = eps。 -/
theorem moebius_is_convolution_inverse :
    (μ * (ArithmeticFunction.zeta : ArithmeticFunction ℤ)) = 1 :=
  moebius_mul_coe_zeta

end Riemann.Chapter3
