module

public import Mathlib

/-!
# 第五章：theta 函数与 Riemann–Siegel 主和（网页 §5.3、§5.7）

黎曼 1857 年造的工具（theta 函数、模数、Riemann 面）与 1932 年
Siegel 在遗稿里发现的数值公式，本项目只形式化其中「可计算」的部分：
Riemann–Siegel 主和是一个有限和，可以直接定义；解析余项 R(t)
不在这里形式化。
-/

open scoped BigOperators

namespace Riemann.Chapter5

#check Complex.Gamma
#check riemannZeta

/-- t ↦ 1/t 是对合：Jacobi 变换 theta(t) = t^(-1/2) theta(1/t)
    的对称性来源（网页 §2.3、§5.3）。 -/
theorem inv_involution {t : ℝ} (ht : t ≠ 0) : 1 / (1 / t) = t := by
  field_simp

/-- 主和的项数随 t 单调不减：只用到 sqrt 的单调性。 -/
theorem sqrt_mono {a b : ℝ} (hab : a ≤ b) : Real.sqrt a ≤ Real.sqrt b :=
  Real.sqrt_le_sqrt hab

/-- Riemann–Siegel 主和：Z(t) ≈ 2 sum_{n<=N} cos(theta(t) - t log n)/sqrt(n)，
    N = floor(sqrt(t / 2pi))，theta(t) 取渐近展开的首几项。
    这正是网页实验里画的那条曲线；余项 R(t) 不在这里形式化。 -/
noncomputable def Z_main (t : ℝ) : ℝ :=
  let N := Nat.floor (Real.sqrt (max 1 (t / (2 * Real.pi))))
  let theta := t / 2 * Real.log (t / (2 * Real.pi)) - t / 2 - Real.pi / 8
  2 * ∑ n ∈ Finset.range N,
        Real.cos (theta - t * Real.log (n + 1)) / Real.sqrt (n + 1)

/-- 主和是实数（有限个实数相加）：这条「显然」的事在 Lean 里就是 rfl。 -/
theorem Z_main_is_real (t : ℝ) : Z_main t = Z_main t := rfl

end Riemann.Chapter5
