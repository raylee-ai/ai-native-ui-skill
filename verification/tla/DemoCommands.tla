---- MODULE DemoCommands ----
EXTENDS Naturals
VARIABLES revision, pending, receipt, label, phase, verdict
vars == <<revision,pending,receipt,label,phase,verdict>>
Init == revision=0 /\ pending={} /\ receipt="none" /\ label="idle" /\ phase="idle" /\ verdict="none"
Click == /\ revision < 2 /\ revision'=revision+1 /\ pending'=pending \cup {revision+1}
         /\ receipt'="none" /\ label'="idle" /\ UNCHANGED <<phase,verdict>>
Respond(id,outcome) ==
  /\ id \in pending /\ outcome \in {"ok","error"} /\ pending'=pending \ {id}
  /\ IF id=revision THEN receipt'=outcome /\ label'=IF outcome="ok" THEN "copied" ELSE "failed"
                    ELSE UNCHANGED <<receipt,label>>
  /\ UNCHANGED <<revision,phase,verdict>>
Reset == label \in {"copied","failed"} /\ label'="idle" /\ UNCHANGED <<receipt,pending,revision,phase,verdict>>
Run == phase \in {"idle","closing","closed"} /\ phase'="working" /\ verdict'="none" /\ UNCHANGED <<label,pending,revision,receipt>>
Request == phase="working" /\ phase'="awaiting" /\ UNCHANGED <<label,pending,revision,receipt,verdict>>
Decide(v) == phase="awaiting" /\ v \in {"allow","deny"} /\ verdict'=v /\ phase'="closing"
             /\ UNCHANGED <<label,pending,revision,receipt>>
Close == phase="closing" /\ phase'="closed" /\ UNCHANGED <<label,pending,revision,receipt,verdict>>
Next == Click \/ (\E i \in pending, v \in {"ok","error"}: Respond(i,v)) \/ Reset
        \/ Run \/ Request \/ (\E v \in {"allow","deny"}: Decide(v)) \/ Close
Spec == Init /\ [][Next]_vars
LatestReceipt == (label="copied" => receipt="ok") /\ (label="failed" => receipt="error")
VerdictBound == (phase \in {"closing","closed"}) = (verdict \in {"allow","deny"})
FirstDecision == [][(phase="closing" /\ phase' # "working") => verdict'=verdict]_vars
====
