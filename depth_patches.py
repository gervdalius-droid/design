"""Standing cabinets are 555 deep by default (the shop's carcass depth), not 560.
Only the defaults change: a new cabinet, the standing presets and the fall-backs for a cabinet with no depth. A saved
cabinet keeps the depth it has."""

PATCHES = [
    ('app', "return { id:uid(), name:'', type:type || 'PASTATOMOS', W:600, H:720, D:560,", "return { id:uid(), name:'', type:type || 'PASTATOMOS', W:600, H:720, D:(type || 'PASTATOMOS') === 'PASTATOMOS' ? 555 : 560,"),
    ('app', "  var d = { id:uid(), name:'', type:'PASTATOMOS', W:600, H:720, D:560,", "  var d = { id:uid(), name:'', type:'PASTATOMOS', W:600, H:720, D:555,"),
    ('engine', "  return { v:1, name:\"\", W:600, H:720, D:560,", "  return { v:1, name:\"\", W:600, H:720, D:555,"),
    ('room', 'function cabD(c) { return +c.D || 560; }', 'function cabD(c) { return +c.D || 555; }'),
    ('assembly', "D:+c.D||560", "D:+c.D||555"),
    ('drawings', "(r.dims ? r.dims.D : 560)", "(r.dims ? r.dims.D : 555)"),
] + [('app', "  { k:'%s',%s type:'PASTATOMOS', W:600, H:720, D:560," % (k, ' ' * (8 - len(k))), "  { k:'%s',%s type:'PASTATOMOS', W:600, H:720, D:555," % (k, ' ' * (8 - len(k))))
     for k in ('pDrawers', 'pDoors', 'pDrDoors', 'pDish', 'pEmpty', 'pBox')]
