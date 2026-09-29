from anki.collection import Collection, ExportAnkiPackageOptions
import time
col = Collection('/private/tmp/claude-501/ankifix/test.anki2')
did = col.decks.id('NEET::Biology')
basic = col.models.by_name('Basic')
cloze = col.models.by_name('Cloze')
rev = col.models.by_name('Basic (and reversed card)')
def add(model, fields, deck=did):
    n = col.new_note(model)
    for i,f in enumerate(fields): n.fields[i]=f
    col.add_note(n, deck)
add(basic, ['What is the powerhouse of the cell?', '<b>Mitochondria</b><br>makes ATP &amp; more'])
add(basic, ['Unit of force?', 'Newton (N)<div>1 N = 1 kg m/s&sup2;</div>'])
add(cloze, ['The {{c1::mitochondrion}} makes {{c2::ATP::molecule}} by {{c1::oxidative phosphorylation}}.', 'Extra info'])
add(rev, ['Front text', 'Back text'])
add(basic, ['', 'empty front'])
add(basic, ['Image card <img src="a.png">', 'answer'], col.decks.id('NEET::Physics'))
cards = sorted(col.find_cards('deck:NEET*'))
c0 = col.get_card(cards[0]); c0.type=2; c0.queue=2; c0.ivl=30; c0.factor=2300; c0.reps=9; c0.lapses=2; c0.due=col.sched.today+5; col.update_card(c0)
c1 = col.get_card(cards[1]); c1.type=1; c1.queue=1; c1.due=int(time.time())+300; c1.reps=1; col.update_card(c1)
print('cards', len(cards), 'today', col.sched.today, 'crt', col.crt)
for legacy, name in [(False,'modern.apkg'),(True,'legacy.apkg')]:
    col.export_anki_package(out_path='/private/tmp/claude-501/ankifix/'+name, options=ExportAnkiPackageOptions(with_scheduling=True, with_deck_configs=False, with_media=False, legacy=legacy), limit=None)
col.close()
