---
title: Why springs break
layout: failures
description: A visual guide to diagnosing a failed spring. Lost length, buckling, broken end coils, broken loops, clashing coils, seized torsion springs, corrosion and cracked disc springs, with the cause and what to change.
lede: Match what you see to a drawing. Each one says what happened and what to change, in numbers you can take to the calculator.
cases:
  - id: set
    title: It came back shorter
    see: The spring is shorter than when it was new, but it is not broken. It may still work, with less force at the same length.
    why: The wire was stressed past its elastic limit and took a permanent set. Usually the working stress is too high, or the spring was pushed solid when it was not designed to survive that.
    fix: Bring the working stress under the allowable value. Thicker wire, a smaller coil diameter, more active coils at the same rate, or a stronger wire such as chrome silicon. We can also preset springs at the factory, which lets them work at a higher stress.
  - id: buckle
    title: It bowed sideways
    see: Under load the middle of the spring moves sideways, rubs on the bore or snaps out of position.
    why: The spring is too slender for the way its ends are held. Between flat plates a steel spring is safe at any travel only if its free length is under about 5¼ times its mean diameter.
    fix: Guide it in a bore or over a rod, shorten it, or increase the coil diameter. If the length is fixed, use two shorter springs with a guided washer between them. The calculator checks this for four end conditions.
  - id: fatigue
    title: It snapped next to the end coil
    see: A clean break, often with a flat, smooth zone and a rougher zone, close to where the closed end coil meets the first active coil.
    why: Fatigue. Each cycle is below the static limit, but the stress range is too large for the number of cycles. The transition into the end coil concentrates stress.
    fix: Tell us the number of cycles and the minimum and maximum lengths. Lower the stress range, choose chrome vanadium or chrome silicon, and ask for shot peening, which puts the surface in compression and raises fatigue life.
  - id: loop
    title: The loop broke off
    see: An extension spring has broken where the loop bends away from the body, not in the coils.
    why: The loop is bent tightly, which raises the stress at the inside of the bend. In cycling springs the loop usually fails before the body.
    fix: Ask for a larger bend radius, a reduced loop, or a swivel or threaded end insert. For anything safety-related, use a compression spring in a drawbar, which still holds if a coil breaks.
  - id: solid
    title: The coils are polished where they touch
    see: Shiny flat marks on the coils, and sometimes a clicking noise as the spring works.
    why: The spring is going solid, or nearly solid, every cycle. The coils hammer each other.
    fix: Keep the working length at least 15% of the travel above solid length. If the space is fixed, use fewer coils of thicker wire, or add a mechanical stop.
  - id: arbor
    title: The torsion spring seized on its shaft
    see: The spring grips the shaft, wears a groove in it, or breaks after binding.
    why: Winding a torsion spring adds coils and shrinks its diameter. A shaft that fits the free spring can be too large once it is wound.
    fix: Size the shaft to about 90% of the inside diameter at full wind-up. Every torsion part page gives the largest shaft for its safe angle.
  - id: corrosion
    title: Pitted, then cracked
    see: Rust or dark pits on the wire, with a crack starting from one of them.
    why: Each pit is a notch. Under cycling load a crack grows from the deepest one, at a stress well under what a clean wire would survive.
    fix: Stainless 302 for wet service, accepting its lower strength. Or a carbon steel spring with a proper coating. Tell us the environment and we will suggest both.
  - id: disc
    title: The disc cracked at the inside edge
    see: A disc spring in a stack has cracked from the top inside edge.
    why: The stack was pressed flat, or used past about 75% of its cone height, or the discs were loaded unevenly because the stack was badly guided.
    fix: Keep deflection within 75% of the cone height of each disc. Guide the stack on a rod with a little clearance, and check the stacking order. Fewer discs in parallel with more in series spreads the travel.
---
