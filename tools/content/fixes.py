# تصحيحات بعد المراجعة البصرية للقصاصات: (صف، درس، رقم) -> حدود جديدة / نوع / نص
RECT = {}
TYPE = {}
TEXT = {}
ADD = {}
def apply(g, lessons):
    for l in lessons:
        T = l.get('txt', [])
        for i, t in enumerate(T):
            k = (g, l['id'], i); t = list(t)
            if k in RECT: t[3] = RECT[k]
            if k in TYPE: t[0] = TYPE[k]
            if k in TEXT: t[4] = TEXT[k]
            T[i] = tuple(t)
    for l in lessons:
        for t in ADD.get((g, l['id']), []): l.setdefault('txt', []).append(t)
    return lessons
def R(g, d):
    for (id, i), b in d.items(): RECT[(g, id, i)] = b
