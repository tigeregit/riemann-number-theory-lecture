module

public import Mathlib
import Riemann.ZetaStatements

/-!
# 第八章：把黎曼猜想写成一行 def，以及「陈述」的伦理（网页 §8.3、§8.5）

mathlib 直接定义了 RiemannHypothesis : Prop。本文件照抄一遍便于对照，
引用本项目 ZetaStatements.lean 里已证的「RH 蕴含临界带版本」，
并把欧拉乘积推广到复数 s 的命题精确陈述出来——但没有给出证明项。
-/

open scoped BigOperators

namespace Riemann.Chapter8

#check RiemannHypothesis
#check riemannZeta_one_sub
#check Riemann.RH_CriticalStrip
#check Riemann.RH_implies_criticalStrip

/-- 网页 §8.3：mathlib 的定义（照抄，便于逐字对照）。
    「构造一个这个类型的项值一百万美元」——本项目当然不提供。 -/
def RiemannHypothesisAgain : Prop :=
  ∀ (s : ℂ) (_ : riemannZeta s = 0) (_ : ¬ ∃ n : ℕ, s = -2 * (n + 1))
    (_ : s ≠ 1), s.re = 1 / 2

/-- 本项目 ZetaStatements.lean 里已证的一个方向（真证明，引用）。 -/
theorem RH_implies_criticalStrip_again (h : RiemannHypothesis) :
    Riemann.RH_CriticalStrip :=
  Riemann.RH_implies_criticalStrip h

/-- 网页 §8.5：欧拉乘积推广到复数 s 的精确陈述（只陈述，不证明）。
    注意用 ∏'（tsum/tprod）而不是有限乘积 ∏。 -/
def EulerProductHolds : Prop :=
  ∀ s : ℂ, 1 < Complex.re s →
    riemannZeta s = ∏' p : Nat.Primes, (1 - (p : ℂ) ^ (-s))⁻¹

/-- 「陈述」并非空话：从它可以推出 s = 2 处的一条具体等式（真证明）。 -/
theorem eulerProductHolds_at_two (h : EulerProductHolds) :
    riemannZeta (2 : ℂ) = ∏' p : Nat.Primes, (1 - (p : ℂ) ^ (-(2 : ℂ)))⁻¹ := by
  exact h 2 (by norm_num)

end Riemann.Chapter8
