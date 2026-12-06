# Tactical playbooks — 6 December 2026

The five playable levels remain Sandbox, Relaxed, Easy, Standard and Hard. Playbooks are cumulative decision capabilities in `src/ai.js`, executed by the existing combat and strategic controllers. No unit limits, worker targets, thought intervals, resource/stat multipliers or fog rules were increased by this change.

| Difficulty | New tactical repertoire |
| --- | --- |
| Sandbox | None. Existing learning behavior remains. |
| Relaxed | Small raids on visible, exposed workers and merchants; withdraw when defenders respond. |
| Easy | Relaxed's raids plus flanking when the force is large enough, and bait-and-withdraw counterattacks supported by a completed tower and waiting guards. |
| Standard | Easy's tactics plus raids on extractors/depots and attrition through economic pressure and avoiding recently failed assault objectives. Existing combined-arms and artillery logic remains. |
| Hard | Standard's tactics plus small feints during assembly, concurrent raids, and a separate reachable objective while the main army advances. |

Tactics are conditional: no fake concealment or forced enemy response; feints move real units and may fail to draw defenders. Ambushes require a faster bait unit, guards, friendly tower support, and favorable observed force balance. Existing mines are used when present; a tower-supported ambush can also work without them. Secondary attacks require spare troops and a reachable weakly guarded target. Raids inspect visible targets and observed threats only. Sandbox has rank zero and none of these additions.

Validation: `tests/ai-tactical-playbook.test.cjs` checks cumulative capability gates, normal economic rates, merchant raids for all non-Sandbox settings, hidden-target exclusion, actual bait/withdraw/counterattack orders, Hard's separate attacks and feints, and Standard's response to a failed assault. Simulation, legacy gameplay, AI recovery, sustainability, strategy, advanced tactics, operations repair, decision competences, continuity and Challenging regression suites passed. These behavior tests are not difficulty win-rate certification.

## Fortifications and breakthroughs

Every non-Sandbox playbook now stages town defenses. Towers support entrances; three normally constructed wall segments are converted through the player's existing gate API before the adjacent perimeter is closed. Mine coverage is interleaved with wall building. Unbuildable sectors remain open rather than trapping the workforce. Existing defensive logistics also protects remote collectors and markets. Standard identifies one forward choke position; Hard can establish up to three along discovered routes, with short wall lines across charted narrow passages. These are terrain-based choke candidates, not an assertion that the AI knows every possible hidden route.

Each placement uses normal affordability, worker construction, terrain rules and private navigation. Bootstrap income, trade recovery, relocation and a stalled economy suspend new perimeter work. Tests manually finish foundations to inspect planning efficiently; ordinary construction speed remains covered by gameplay tests. `tests/ai-fortifications.test.cjs` checks all twelve civilizations, all five playable tier gates, exact resource deductions, friendly-only gates, save/load, and a five-cell passage that enemies cannot cross but friendly units can.

Breach exploitation is shared reliability behavior: advancing armies periodically test a discovered route to an inner objective. When the route is open, they change a wall objective to that inner target and suppress nearby wall acquisition during the advance. Both tactical targeting and automatic unit targeting respect this short-lived order. A closed route restores normal breaching. Units can still fight actual defenders. The regression first tests a closed wall, destroys three real sections, and verifies the army advances instead of selecting adjacent walls.

Defense budgets may use remaining resources in already served deposits to finance the outstanding research reserve; unknown deposits, speculative colonies and future trade receipts do not count. All construction is still paid from current stock, with at least 100 Ore left in hand. The final 15-minute 700-cell development smoke reached four towers, ten mines, 19 wall sections and one gate while continuing to expand; see the hashed continuity report.
