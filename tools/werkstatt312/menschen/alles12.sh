cd /home/claude/work/zivi; A=${1:-mika,lena,otto,yuna,viktor,rosa,bruno,amara,timo,nele,kenji,ines}
IFS=, read -ra N <<< "$A"; h1=(); h2=(); for i in "${!N[@]}"; do if ((i%2)); then h1+=(${N[i]}); else h2+=(${N[i]}); fi; done
(python3 neu12.py $(IFS=,; echo "${h1[*]}") > lager/h1.log 2>&1) & (python3 neu12.py $(IFS=,; echo "${h2[*]}") > lager/h2.log 2>&1) & wait; grep -h "fertig\|FEHLER\|Error" lager/h1.log lager/h2.log
