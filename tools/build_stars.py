#!/usr/bin/env python3
"""밤하늘 자료 만들기: python3 tools/build_stars.py <d3-celestial/data 폴더> → web/lib3d/sky/stars.json
자료: d3-celestial (Olaf Frohn, BSD 3-Clause) 의 stars.6.json · starnames.json · constellations.json · constellations.lines.json
결과: s = [적경, 적위(0.01도), 등급, 색지수(0.1)] 이어 붙임(밝은 순), n = {별 순번: 이름}, c = [[이름, 라틴어 이름, 설명, [별 순번(밝은 순)], [선(적경, 적위 0.01도 이어 붙임)…]]…]"""
import json
import os
import sys

DESC = """And|바위에 묶였다가 페르세우스에게 구출된 공주. 맨눈으로 보이는 가장 먼 천체인 안드로메다은하가 여기 있다.
Ant|18세기에 이름 붙은 남쪽 하늘의 공기 펌프. 밝은 별이 없다.
Aps|남쪽 하늘의 극락조. 우리나라에서는 보이지 않는다.
Aqr|물병을 기울이는 미소년 가니메데. 황도 12궁의 하나.
Aql|제우스의 독수리. 가장 밝은 알타이르가 칠월칠석의 견우성으로 불린다.
Ara|신들이 맹세를 올린 제단. 남쪽 지평선 아래에 낮게 있다.
Ari|황금 털을 가진 양. 황도 12궁의 첫째.
Aur|염소를 안은 마차꾼. 노란 카펠라가 겨울 하늘 높이 빛나는 오각형.
Boo|큰곰을 쫓는 목동. 주황빛 아크투루스는 북쪽 하늘에서 가장 밝은 별이다.
Cae|조각가의 끌. 어두운 별 몇 개로 된 작은 별자리.
Cam|북극성 곁의 기린. 넓지만 밝은 별이 없다.
Cnc|헤라클레스에게 밟힌 게. 가운데에 프레세페성단(벌집성단)이 흐릿하게 보인다.
CVn|목동이 끄는 두 마리 사냥개. 북두칠성 손잡이 아래에 있다.
CMa|오리온을 따르는 큰 사냥개. 밤하늘에서 가장 밝은 별 시리우스가 있다.
CMi|오리온의 작은 사냥개. 프로키온은 시리우스·베텔게우스와 겨울의 대삼각형을 이룬다.
Cap|윗몸은 염소, 아랫몸은 물고기. 황도 12궁의 하나.
Car|아르고호의 배 밑바닥. 두 번째로 밝은 별 카노푸스(노인성)는 남해안과 제주에서 낮게 보인다.
Cas|허영심 많은 왕비. W자 모양으로 북극성을 찾는 길잡이가 된다.
Cen|반은 사람, 반은 말. 태양에서 가장 가까운 별 무리인 알파 센타우리가 있다.
Cep|에티오피아의 왕, 카시오페이아의 남편. 뾰족한 집 모양.
Cet|안드로메다를 노린 바다 괴물. 밝기가 크게 변하는 별 미라가 있다.
Cha|남극 가까이의 카멜레온. 우리나라에서는 보이지 않는다.
Cir|제도용 컴퍼스. 남쪽 하늘의 아주 작은 별자리.
Col|노아가 날려 보낸 비둘기. 큰개자리 남쪽에 있다.
Com|이집트 왕비 베레니케가 바친 머리카락. 은하단이 모여 있는 곳.
CrA|남쪽의 왕관. 궁수자리 발치의 작은 반원.
CrB|아리아드네의 왕관. 별 일곱 개가 예쁜 반원을 그린다.
Crv|아폴론의 까마귀. 봄 하늘 남쪽의 작은 사다리꼴.
Crt|아폴론의 술잔. 까마귀자리 옆에 있다.
Cru|가장 작은 별자리. 남반구에서 남쪽을 찾는 길잡이.
Cyg|은하수를 따라 나는 고니. 북십자성으로도 불리며 데네브가 꼬리다.
Del|은하수 가장자리에서 뛰어오르는 돌고래. 작은 마름모가 귀엽다.
Dor|남쪽 하늘의 황새치. 대마젤란은하가 걸쳐 있다.
Dra|북극성을 감싸고 도는 용. 옛 이집트 때는 이 별자리의 투반이 북극성이었다.
Equ|망아지. 두 번째로 작은 별자리.
Eri|오리온의 발치에서 남쪽 끝까지 흐르는 긴 강. 끝에 아케르나르가 있다.
For|화학자의 화로. 먼 은하들이 많은 어두운 자리.
Gem|사이좋은 쌍둥이 카스토르와 폴룩스. 황도 12궁의 하나로 12월에 별똥별이 쏟아진다.
Gru|목을 뻗은 두루미. 가을 남쪽 지평선 가까이에 있다.
Her|영웅 헤라클레스. 가운데 사다리꼴 옆에 큰 구상성단 M13이 있다.
Hor|추시계. 남쪽 하늘의 어두운 별자리.
Hya|헤라클레스가 물리친 물뱀. 88개 가운데 가장 크다.
Hyi|남극 가까이의 물뱀. 우리나라에서는 보이지 않는다.
Ind|남쪽 하늘의 인디언. 밝은 별이 없다.
Lac|고니와 안드로메다 사이의 작은 도마뱀.
Leo|헤라클레스가 잡은 네메아의 사자. 물음표를 뒤집은 갈기 끝에 레굴루스가 있다. 황도 12궁의 하나.
LMi|큰곰과 사자 사이의 새끼 사자.
Lep|오리온의 발밑에 숨은 토끼.
Lib|정의의 저울. 황도 12궁 가운데 유일하게 생물이 아니다.
Lup|창에 찔린 이리. 전갈자리 서쪽에 낮게 있다.
Lyn|살쾡이의 눈이 있어야 보인다는 어두운 별자리.
Lyr|오르페우스의 거문고. 베가가 칠월칠석의 직녀성이다.
Men|남아프리카의 테이블산. 88개 가운데 가장 어둡다.
Mic|현미경. 염소자리 남쪽의 어두운 자리.
Mon|겨울의 대삼각형 안에 있는 유니콘. 은하수와 장미성운을 품고 있다.
Mus|남십자자리 아래의 파리.
Nor|목수의 직각자. 전갈자리 남쪽에 있다.
Oct|하늘의 남극을 품은 별자리. 우리나라에서는 보이지 않는다.
Oph|뱀을 든 의사 아스클레피오스. 해가 12월에 지나가는 열세 번째 황도 별자리.
Ori|사냥꾼 오리온. 나란한 허리띠 세 별과 붉은 베텔게우스, 푸른 리겔이 겨울 하늘을 지배한다. 허리 아래에 오리온대성운이 있다.
Pav|남쪽 하늘의 공작.
Peg|날개 달린 말. 가을 하늘의 커다란 사각형이 몸통이다.
Per|메두사의 머리를 든 영웅. 밝기가 변하는 '악마의 별' 알골이 있고 8월에 별똥별이 쏟아진다.
Phe|불 속에서 되살아나는 새. 가을 남쪽 지평선에 낮게 있다.
Pic|화가의 이젤. 카노푸스 옆에 있다.
Psc|끈으로 묶인 두 물고기. 지금의 춘분점이 있는 황도 12궁의 하나.
PsA|물병에서 흐르는 물을 받아 마시는 물고기. 포말하우트가 가을 남쪽 하늘에 홀로 밝다.
Pup|아르고호의 뒷부분. 큰개자리 남동쪽의 은하수 속에 있다.
Pyx|배의 나침반. 아르고호의 돛대 곁에 있다.
Ret|망원경 속 그물눈. 남쪽 하늘의 작은 마름모.
Sge|큐피드의 화살. 세 번째로 작지만 모양이 또렷하다.
Sgr|활을 당기는 켄타우로스. 주전자 모양이며 우리은하의 중심이 이쪽에 있다. 황도 12궁의 하나.
Sco|오리온을 쓰러뜨린 전갈. 붉은 심장 안타레스와 휘어진 꼬리가 여름 남쪽 하늘에 뚜렷하다. 황도 12궁의 하나.
Scl|조각가의 작업실. 우리은하의 남극 방향이다.
Sct|폴란드 왕의 방패. 은하수가 특히 짙은 곳.
Ser|뱀주인이 잡은 뱀. 머리와 꼬리로 나뉜 유일한 별자리.
Sex|항해용 육분의. 사자자리 아래의 어두운 자리.
Tau|에우로페를 태운 황소. 붉은 눈 알데바란과 플레이아데스성단(좀생이별)이 있다. 황도 12궁의 하나.
Tel|망원경. 궁수자리 남쪽에 있다.
Tri|안드로메다 아래의 작은 삼각형. 삼각형자리은하 M33이 있다.
TrA|남쪽 하늘의 또렷한 삼각형.
Tuc|큰부리새. 소마젤란은하가 있다.
UMa|칼리스토가 변한 큰 곰. 엉덩이와 꼬리가 북두칠성이다.
UMi|칼리스토의 아들 아르카스. 꼬리 끝이 북극성이다.
Vel|아르고호의 돛. 남쪽 은하수 속에 있다.
Vir|곡식을 든 여신. 흰 스피카가 봄 하늘에 빛나고 수많은 은하가 모여 있다. 황도 12궁의 하나.
Vol|바다 위를 나는 물고기. 남쪽 하늘의 작은 별자리.
Vul|거위를 문 여우. 여름의 대삼각형 안에 있다."""
RENAME = {11767: "북극성(폴라리스)", 91262: "직녀성(베가)", 97649: "견우성(알타이르)", 30438: "노인성(카노푸스)", 59747: "이마이"}


def main(src):
    def load(name):
        with open(os.path.join(src, name), encoding="utf-8") as f:
            return json.load(f)
    names, feats = load("starnames.json"), load("stars.6.json")["features"]
    feats.sort(key=lambda x: x["properties"]["mag"])
    desc = dict(x.split("|", 1) for x in DESC.splitlines())
    stars, label, member = [], {}, {}
    for i, x in enumerate(feats):
        ra, dec = x["geometry"]["coordinates"]
        p = x["properties"]
        stars += [round(ra % 360 * 100), round(dec * 100), round(p["mag"] * 10), round(float(p.get("bv") or 0.6) * 10)]
        n = names.get(str(x["id"])) or {}
        ko = RENAME.get(x["id"]) or n.get("ko")
        if ko and p["mag"] < 4:
            label[i] = ko
            member.setdefault(n.get("c"), []).append(i)
    lines = {}
    for x in load("constellations.lines.json")["features"]:
        lines.setdefault(x["id"], []).extend([[round(v * 100) for pt in ln for v in (pt[0] % 360, pt[1])] for ln in x["geometry"]["coordinates"]])
    cons, seen = [], set()
    for x in load("constellations.json")["features"]:
        k, p = x["id"], x["properties"]
        if k in seen:   # 뱀자리는 머리·꼬리 둘로 나뉘어 있다
            continue
        seen.add(k)
        cons.append([p["ko"], p["la"].replace("Maior", "Major"), desc[k], member.get(k, [])[:5], lines[k]])
    out = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "web", "lib3d", "sky", "stars.json")
    with open(out, "w", encoding="utf-8") as f:
        json.dump({"s": stars, "n": label, "c": cons}, f, ensure_ascii=False, separators=(",", ":"))
    print("별", len(stars) // 4, "이름", len(label), "별자리", len(cons), os.path.getsize(out), "바이트")


if __name__ == "__main__":
    main(sys.argv[1])
