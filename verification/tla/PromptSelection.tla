---- MODULE PromptSelection ----
EXTENDS Naturals
VARIABLES draft, menu, active, count, composed, beforeRedraw, event
vars == <<draft,menu,active,count,composed,beforeRedraw,event>>
Init == draft="empty" /\ menu="closed" /\ count=0 /\ active=0 /\ composed=FALSE /\ beforeRedraw="empty" /\ event="init"
Edit(n) == /\ n \in 0..2 /\ draft'="typed" /\ menu'="open" /\ count'=n /\ active'=(IF n=0 THEN 0 ELSE 1)
           /\ event'="edit" /\ UNCHANGED <<beforeRedraw,composed>>
Arrow == /\ menu="open" /\ active'=(IF count=0 THEN 0 ELSE (active % count)+1)
         /\ event'="arrow" /\ UNCHANGED <<draft,menu,count,beforeRedraw,composed>>
Compose == composed'=TRUE /\ event'="compose" /\ UNCHANGED <<draft,menu,active,count,beforeRedraw>>
Release == composed'=FALSE /\ event'="release" /\ UNCHANGED <<draft,menu,active,count,beforeRedraw>>
Pick(i) == /\ menu="open" /\ i \in 1..count /\ draft'="choice" /\ menu'="closed" /\ count'=0 /\ active'=0
           /\ event'="pick" /\ UNCHANGED <<beforeRedraw,composed>>
Enter == IF composed \/ (menu="open" /\ count=0) THEN UNCHANGED vars
         ELSE IF menu="open" THEN Pick(active)
              ELSE draft'="empty" /\ event'="send" /\ UNCHANGED <<menu,count,active,beforeRedraw,composed>>
Redraw == beforeRedraw'=draft /\ menu'="closed" /\ count'=0 /\ active'=0 /\ event'="redraw"
          /\ UNCHANGED draft /\ composed'=FALSE
Next == (\E n \in 0..2: Edit(n)) \/ Arrow \/ Compose \/ Release \/ Enter \/ (\E n \in 1..count: Pick(n)) \/ Redraw
Spec == Init /\ [][Next]_vars
OwnsSelection == IF menu="closed" \/ count=0 THEN active=0 ELSE active \in 1..count
KeepDraft == event="redraw" => draft=beforeRedraw
CompositionBlocksEnter == [][(composed /\ event'="send" /\ event' # event) => FALSE]_vars
====
