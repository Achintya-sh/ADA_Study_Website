"""Checks the Mock End Sem papers (src/data/endsem.py) and their place on the built Ladder page.

Computed answers are already asserted while endsem.py builds (each one is the output of running code, and
must differ from every wrong option). This file checks the shape of each paper against the real Mock End Sem,
independent re-computations of a sample of answers, the links, and the built page.
"""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'src', 'data'))
import endsem  # noqa: E402

D = endsem.DATA
fails = []


def check(cond, msg):
    if not cond:
        fails.append(msg)


papers = D['papers']
check(len(papers) == 6, '6 papers')
check(D['marks'] == {'mcq': 2, 'coding': 7, 'minutes': 180}, 'marks: 2 per MCQ, 7 per coding question, 180 minutes')
seen_q, seen_lc = set(), set()
letters = [0, 0, 0, 0]
for P in papers:
    check(len(P['mcq']) == 15, P['name'] + ': 15 MCQs')
    check(len(P['coding']) == 10, P['name'] + ': 10 coding questions')
    check(len(P['mcq']) * 2 + len(P['coding']) * 7 == 100, P['name'] + ': 100 marks in total')
    check([q['slot'] for q in P['mcq']] == endsem.MCQ_SLOTS, P['name'] + ': MCQ slots in the blueprint order')
    check([c['lvl'] for c in P['coding']] == [1, 1, 2, 2, 3, 3, 3, 3, 4, 5], P['name'] + ': coding levels 1,1,2,2,3,3,3,3,4,5 like the real paper')
    for q in P['mcq']:
        check(len(q['o']) == 4 and len(set(q['o'])) == 4, 'four distinct options: ' + q['q'][:60])
        check(0 <= q['a'] < 4, 'answer index in range: ' + q['q'][:60])
        check(q['why'] and '{ans}' not in q['why'], 'explanation filled in: ' + q['q'][:60])
        check(q['q'] not in seen_q or q['q'].startswith('What is the time complexity of solve'), 'question not repeated across papers: ' + q['q'][:60])
        seen_q.add(q['q'])
        letters[q['a']] += 1
    for c in P['coding']:
        check(c['lc'] not in seen_lc, 'coding question not repeated across papers: %d' % c['lc'])
        seen_lc.add(c['lc'])
        check(re.fullmatch(r'https://leetcode\.com/problems/[a-z0-9-]+/', c['u']) is not None, 'LeetCode link: %d' % c['lc'])
        if c['newton']:
            check(c['newton']['u'].startswith('https://my.newtonschool.co/course/'), 'Newton link: %d' % c['lc'])
        if c['how']:
            check(re.fullmatch(r'stops/ch2[0-5]\.html#[a-z0-9-]+', c['how']['u']) is not None, 'how-to link: %s' % c['how']['u'])
            target = c['how']['u'].split('#')[1]
            stop = c['how']['u'].split('/')[1].split('#')[0]
            page = os.path.join(ROOT, 'dist', 'stops', stop)
            if os.path.exists(page):
                check(('id="%s"' % target) in open(page, encoding='utf-8').read(), 'how-to target exists: ' + c['how']['u'])
check(min(letters) >= 15, 'correct letters spread over A–D: %s' % letters)


# independent re-computation of a sample of answers (different code from endsem.py)
def ans(p, i):
    q = papers[p]['mcq'][i]
    return q['o'][q['a']]


def master_case(a, b, k):
    import math
    c = math.log(a, b)
    return 'leaves' if c > k + 1e-9 else ('equal' if abs(c - k) < 1e-9 else 'root')


check(ans(0, 13) == 'Θ(n log n)' and master_case(3, 4, 1) == 'root', 'P1 Master: 3T(n/4) + n log n')
check(ans(2, 13) == 'Θ(n³)' and master_case(8, 2, 2) == 'leaves', 'P3 Master: 8T(n/2) + n²')
check(ans(1, 13) == 'Θ(n² log n)' and master_case(4, 2, 2) == 'equal', 'P2 Master: 4T(n/2) + n²')


def fib_calls(n):
    return 1 if n <= 1 else 1 + fib_calls(n - 1) + fib_calls(n - 2)


check(ans(0, 12) == str(fib_calls(5)), 'P1 plain fib(5) call count')
check(ans(4, 12) == str(2 ** 5 - 1), 'P5 f(n−1) twice: 31 calls for n = 4')
check(ans(0, 9) == '4', 'P1 pivot 7 ends at index 4')
check(ans(5, 9) == '3', 'P6 pivot 5 ends at index 3 (same as the Mid Sem question)')
check(ans(1, 11) == '2', 'P2 4-Queens has 2 solutions')
check(ans(5, 6) == '10', 'P6 3 × 4 grid paths = C(5, 2) = 10')
check(ans(3, 6) == '2', 'P4 coins [1, 5, 6, 9] for 11 = 2')
check(ans(0, 10) == '11', 'P1 Dijkstra A → E = 11')

# the built Ladder page carries the widget and the data
lad = os.path.join(ROOT, 'dist', 'ladder.html')
if os.path.exists(lad):
    html = open(lad, encoding='utf-8').read()
    js = ''.join(open(os.path.join(ROOT, 'dist', s), encoding='utf-8').read() for s in re.findall(r'src="(assets/runtime-\d+\.js)"', html))
    check('data-w="endsem"' in html, 'ladder.html has the Mock End Sem widget')
    check('Mock End Sem 6' in js, 'the Ladder page scripts carry the six papers')
    check('__ENDSEM_DATA__' not in js, 'the data placeholder was replaced')
    check('(3 h, 15 Q)' not in js and 'endPaper' not in js, 'the old generated Mock End Sem papers are gone')

if fails:
    print('\n'.join('FAIL: ' + f for f in fails))
    sys.exit(1)
print('MOCK END SEM CHECKS PASSED (%d papers, %d MCQs, %d coding questions)' % (len(papers), sum(len(P['mcq']) for P in papers), sum(len(P['coding']) for P in papers)))
