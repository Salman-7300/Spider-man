cd /home/claude/work/zivi
A=${1:-mika,lena,otto,yuna,viktor,rosa,bruno,amara}
IFS=, read -ra N <<< "$A"; h1=(); h2=(); for i in "${!N[@]}"; do if ((i%2)); then h1+=(${N[i]}); else h2+=(${N[i]}); fi; done
lauf(){ for n in "$@"; do python3 outfits.py $n > lager/$n.log 2>&1 && python3 zivibau.py $n >> lager/$n.log 2>&1; grep "fertig\|rror" lager/$n.log | cut -c1-190; done; }
lauf "${h1[@]}" & lauf "${h2[@]}" & wait
