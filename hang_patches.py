"""Hanging cabinets by default (Dec 2026): the top and the bottom between the sides, a fibreboard (plaušas, HDF 3) back nailed
on instead of a solid one. Two new per-type settings — the top on / between the sides and the bottom under / between them —
reach every new cabinet; saved cabinets keep their construction, and the shop's stored hanging-cabinet settings are moved over once."""

PATCHES = [
    ('app', "      'PASTATOMOS':  { joinery:'confirmat', top:'rails', back:'none', backFix:'confirmat', topOverFacade:false, legs:true,  railFront:'h', railBack:'h', railBottom:false },\n"
            "      'PAKABINAMOS': { joinery:'confirmat', top:'full',  back:'top',  backFix:'confirmat', topOverFacade:false, legs:false, railFront:'h', railBack:'h', railBottom:false },\n"
            "      'ŪKINĖ':       { joinery:'confirmat', top:'full',  back:'top',  backFix:'cam',       topOverFacade:false, legs:true,  railFront:'h', railBack:'h', railBottom:false }",
            "      'PASTATOMOS':  { joinery:'confirmat', top:'rails', back:'none', backFix:'confirmat', topOverFacade:false, legs:true,  railFront:'h', railBack:'h', railBottom:false, topMount:'over',   bottom:'under' },\n"
            "      'PAKABINAMOS': { joinery:'confirmat', top:'full',  back:'hdf',  backFix:'confirmat', topOverFacade:false, legs:false, railFront:'h', railBack:'h', railBottom:false, topMount:'inside', bottom:'inside' },\n"
            "      'ŪKINĖ':       { joinery:'confirmat', top:'full',  back:'top',  backFix:'cam',       topOverFacade:false, legs:true,  railFront:'h', railBack:'h', railBottom:false, topMount:'over',   bottom:'under' }"),
    ('app', "           backs:[legacyBack(ty)], backMount:ty.back === 'inside' ? 'inside' : 'top' };\n}",
            "           backs:[legacyBack(ty)], backMount:ty.back === 'inside' ? 'inside' : 'top',\n"
            "           topMount:ty.topMount === 'inside' ? 'inside' : 'over', bottom:ty.bottom === 'inside' ? 'inside' : 'under', bottomZ:0 };   // the top and the bottom: on / under the sides or between them\n}"),
    # a saved cabinet keeps its construction: the new keys only for cabinets made now
    ('app', "  c.cnc = Object.assign(base, had);\n",
            "  c.cnc = Object.assign(base, had);\n  if (had.topMount === undefined) delete c.cnc.topMount; if (had.bottom === undefined) { delete c.cnc.bottom; delete c.cnc.bottomZ; }   // saved before these were type settings: as it was built\n"),
    # the shop's stored settings: hanging cabinets moved over to the new default once
    ('app', "  s.materials = s.materials || []; s.edges = s.edges || []; s.worktops = s.worktops || []; })();",
            "  s.materials = s.materials || []; s.edges = s.edges || []; s.worktops = s.worktops || [];\n"
            "  if (!s.hangV2) { s.hangV2 = 1; Object.assign(s.types.PAKABINAMOS, { back:'hdf', topMount:'inside', bottom:'inside' }); } })();   // Dec 2026: hanging — top and bottom between the sides, plaušas back"),
    # Settings: the two rows
    ('app', "['top', t('top'), [['rails', t('topRails')], ['full', t('topFull')]]], ",
            "['top', t('top'), [['rails', t('topRails')], ['full', t('topFull')]]], ['topMount', S.lang === 'lt' ? 'Viršus ant / tarp šonų' : 'Top on / between the sides', [['over', t('topOn')], ['inside', t('topInside')]]], ['bottom', S.lang === 'lt' ? 'Dugnas po / tarp šonų' : 'Bottom under / between the sides', [['under', t('botUnder')], ['inside', t('botInside')]]], "),
    # changing a cabinet's type takes the type's construction
    ('app', "['joinery', 'top', 'back', 'backFix', 'topOverFacade', 'legs'].forEach(function (k) { tg.obj.cnc[k] = ty[k]; });",
            "['joinery', 'top', 'back', 'backFix', 'topOverFacade', 'legs', 'topMount', 'bottom'].forEach(function (k) { if (ty[k] !== undefined) tg.obj.cnc[k] = ty[k]; }); if (ty.bottom) tg.obj.cnc.bottomZ = 0; tg.obj.cnc.backs = (tg.obj.cnc.backs || [legacyBack(ty)]).map(function () { return legacyBack(ty); });"),
]

# the top and the bottom between the sides are the hanging cabinet's standard joints now: drilled as the base cabinet's bottom
# under the sides, turned round (Ø8 through the side 50 mm from the front and the back, Ø5 × 32 into the board's end at
# mid-thickness, a third one past 550 mm) — no more "not yet checked against SWOOD" on every hanging cabinet
PATCHES += [
    ('engine', "U('dugnas tarp šonų');", ""),
    ('engine', "U('viršus tarp šonų')", "0"),
]
