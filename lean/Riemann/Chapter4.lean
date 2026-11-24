import Mathlib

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

/-- RH 蕴含的误差项：只精确陈述，不证明（需要零点信息）。 -/
def SharpPNT : Prop :=
  ∃ C : ℝ, ∀ x : ℝ, 2 ≤ x →
    |(π ⌊x⌋₊ : ℝ) - x / Real.log x| ≤ C * Real.sqrt x * Real.log x

end Riemann.Chapter4
