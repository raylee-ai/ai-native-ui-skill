---- MODULE SiteBuild ----
VARIABLES stage, live, original, backup, foreign
vars == <<stage,live,original,backup,foreign>>
Init == stage="idle" /\ live \in {"empty","old","private"} /\ original=live /\ backup="none" /\ foreign=(live="private")
Start == stage="idle" /\ stage'="staging" /\ UNCHANGED <<live,original,backup,foreign>>
Reject == stage="staging" /\ stage'="stopped" /\ UNCHANGED <<live,original,backup,foreign>>
Prepare == stage="staging" /\ ~foreign /\ stage'="ready" /\ UNCHANGED <<live,original,backup,foreign>>
Save == stage="ready" /\ backup'=live /\ live'="empty" /\ stage'="swap" /\ UNCHANGED <<foreign,original>>
Install == stage="swap" /\ live'="new" /\ stage'="installed" /\ UNCHANGED <<backup,original,foreign>>
Restore == stage="swap" /\ live'=backup /\ backup'="none" /\ stage'="stopped" /\ UNCHANGED <<foreign,original>>
KeepBackup == stage="swap" /\ stage'="recovery" /\ UNCHANGED <<live,original,backup,foreign>>
Cleanup == stage="installed" /\ backup'="none" /\ stage'="done" /\ UNCHANGED <<live,original,foreign>>
Next == Start \/ Reject \/ Prepare \/ Save \/ Install \/ Restore \/ KeepBackup \/ Cleanup
        \/ (stage \in {"done","stopped","recovery"} /\ UNCHANGED vars)
Spec == Init /\ [][Next]_vars
ForeignPreserved == foreign => live="private"
Recoverable == (stage="recovery" => backup=original) /\ (stage="stopped" => live=original)
Published == stage="done" => live="new"
====
