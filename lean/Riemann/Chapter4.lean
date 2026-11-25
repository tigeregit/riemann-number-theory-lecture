module

public import Mathlib

/-!
# 第四章：三角不等式与素数定理（网页 §4.1、§4.2）

网页 §4.1 里「3 + 4cos(theta) + cos(2theta) >= 0」是整条
「zeta 在 Re s = 1 上无零点」论证的核心。这里给出它的完整形式化证明，
并把素数定理的完整形式化陈述（mathlib 已证）摆出来。
-/

open scoped BigOperators Nat.Prime
open Filter Asymptotics

namespace Riemann.Chapter4

/-- 网页 §4.1 的三角恒等式：完整证明。 -/
theorem nonvanishing_trig (θ : ℝ) :
    3 + 4 * Real.cos θ + Real.cos (2 * θ) = 2 * (1 + Real.cos θ) ^ 2 := by
  rw [Real.cos_two_mul]
  ring

/-- 由上式立刻得到非负性：这是无零点论证里唯一用到的不等式。 -/
theorem nonvanishing_trig_nonneg (θ : ℝ) :
    0 ≤ 3 + 4 * Real.cos θ + Real.cos (2 * θ) := by
  rw [nonvanishing_trig]
  nlinarith [sq_nonneg (1 + Real.cos θ)]

#check Nat.isEquivalent_primeCounting
#check RiemannHypothesis

/-- 素数定理的完整形式化陈述（mathlib 已证，见 WeakPNT.lean）。 -/
theorem prime_number_theorem :
    (fun x : ℝ => (π ⌊x⌋₊ : ℝ)) ~[atTop] (fun x : ℝ => x / Real.log x) :=
  Nat.isEquivalent_primeCounting

/-- 对数积分 Li(x) = ∫₂ˣ dt/log t（只定义，不求值；主项必须用 Li，不能用 x/log x）。 -/
noncomputable def li (x : ℝ) : ℝ := ∫ t in (2 : ℝ)..x, (Real.log t)⁻¹

/-- RH 蕴含的误差项：只精确陈述，不证明（需要零点信息）。
    注意 RH 给的是 |π(x) − Li(x)| = O(√x log x)，Li(x) − x/log x ~ x/(log x)²
    远大于 √x log x，所以主项必须是 li 而不是 x/log x。 -/
def SharpPNT : Prop :=
  ∃ C : ℝ, ∀ x : ℝ, 2 ≤ x →
    |(π ⌊x⌋₊ : ℝ) - li x| ≤ C * Real.sqrt x * Real.log x

end Riemann.Chapter4
