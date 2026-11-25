module

public import Mathlib

/-!
# 第六章：命题即类型、可信内核、以及第一批战术（网页 §6.2、§6.7）

本文件是教程的热身：每个 example 都是真实通过内核检查的证明项，
没有 sorry、没有 axiom。
-/

namespace Riemann.Chapter6

-- Curry–Howard：合取、析取、蕴含、全称的构造项。
theorem and_intro_example (P Q : Prop) (hP : P) (hQ : Q) : P ∧ Q := ⟨hP, hQ⟩
theorem or_inl_example (P Q : Prop) (hP : P) : P ∨ Q := Or.inl hP
theorem impl_refl (P : Prop) : P → P := fun h => h
theorem forall_example : ∀ n : ℕ, n = n := fun n => rfl

-- decide：可判定命题交给计算（网页 §6.5）。
theorem prime_97 : Nat.Prime 97 := by decide
theorem not_prime_91 : ¬ Nat.Prime 91 := by decide

-- omega / ring / norm_num：三种最常用的战术。
theorem nat_succ_gt (n : ℕ) : n < n + 1 := by omega
theorem ring_example (x y : ℚ) : (x + y) ^ 2 = x ^ 2 + 2 * x * y + y ^ 2 := by ring
theorem norm_num_example : (2 : ℕ) + 2 = 4 := by norm_num

-- 网页 §1.1 的 Bezout 引理在库里已经证好：这是「引用库定理」的例子。
theorem bezout (a b : ℕ) :
    ∃ x y : ℤ, (a : ℤ) * x + (b : ℤ) * y = (Nat.gcd a b : ℤ) := by
  refine ⟨Nat.gcdA a b, Nat.gcdB a b, ?_⟩
  exact (Nat.gcd_eq_gcd_ab a b).symm

end Riemann.Chapter6
