# Ninth round: the words every slot is built from. Imported by config9.py and by the checks.
# W1 to W3 are the three paragraphs of Brandon's message of Dec 2, 2026, 10:42 AM MT; W4 is his whole message of 10:50 AM MT.
W1 = "For the sound on 11 labs, don't forget on model v4 were able to put brackets and explain the sounds like [this]"
W2 = ("I think I'm OK with a 15,000 budget each. But I think we need to have a sound test upfront probably wants the first like a couple thousand tokens are spent. "
      "They can put together videos of the sound effects and I can listen to them before proving more budget spend so I think we need like a beginning cap of like two or 3000 "
      "and then once that sounds good and as approved then they get access to the full 15,000 to finish the project.")
W3 = "I noticed that the chats aren't actually working? Is that because you're still riding the plan?"
W4 = "Awesome, yeah everything you just said sounds great to me. Let's get the models to work on this as soon as you're done with the plan."
W2PART = "a beginning cap of like two or 3000"

# The manager's own words to him. M1 to M3: the opening of the reply of about 10:47 AM MT, as far as it is kept word for word
# (read back from the chat's own history on Dec 2, 2026, 12:07 PM MT). R1 to R4: the read-back of 10:50 to 10:53 AM MT.
M1 = ("Yes, that is the reason. The two project chats finished their part last night (pictures and maps) and have nothing to build from until the plan is final. "
      "The plans are written as drafts here and were checked through the night. They stay drafts under your hold from yesterday, and each build starts on your word.")
M2 = "What is left before the builds can start, all yours:"
M3 = "The two final picture sets from last night."
R1 = "Pictures: both final sets are approved and become the targets."
R2 = "36 hours of quality time each, one 4K film each, three review stops each."
R3 = "Sound: 15,000 credits each, with a first cap of 3,000 each for the sound test and the rest after you approve it."
R4 = "Your hold on the final plans is lifted."

def q(s): return '"' + s + '"'
OWN = "the manager's own words: "

B1042 = "Brandon, Dec 2, 2026, 10:42 AM MT"
B1050 = "Brandon, Dec 2, 2026, 10:50 AM MT"
MSG1042 = q(W1) + " " + q(W2) + " " + q(W3)
# The head of every slot: his 10:50 message whole, then what it answers, with his 10:42 message whole.
HEAD = (B1050 + ": " + q(W4) + " It answers the manager's reply of about 10:47 AM MT to his message of 10:42 AM MT, which reads, whole, in its three paragraphs: " + MSG1042)
PAST = "Past its opening that reply is not kept word for word."
NOANS = "He has not answered the read-back, and silence is not his yes."
READBACK = "The manager's read-back to him, 10:50 to 10:53 AM MT, " + OWN

READING = {
 'W1': "Voice-typed; read as: on ElevenLabs' v4 model a sound can be described in square brackets.",
 'W2': ("Voice-typed; read as: 15,000 credits for each project; a sound test first, inside a first cap of about 2,000 or 3,000 credits; the test comes to him as videos he can listen to; "
        "nothing more is spent until he has approved it; then the build may use the full 15,000."),
 'W3': "Voice-typed; read as: he asks whether the project chats are idle because the manager is still writing the plan.",
 'W4': "Read as: yes to what the manager's reply said; the builds are to begin as soon as the plan is done.",
}

ACCOUNT = ("The manager's reply to him, about 10:47 AM MT, Dec 2, 2026. Its opening is kept word for word, in " + OWN + q(M1) + " It went on, in " + OWN + q(M2)
           + " and the first line under that began, in " + OWN + q(M3) + " " + PAST
           + " By the manager's own account, written the same hour, it went on like this. Still his to say were: the two final picture sets, for which it offered him the words Pictures yes "
           "and noted his words of Dec 1, 2026, 11:51 PM MT on the pictures he had just been sent; three numbers, 36 hours of quality time each, one 4K film each and three review stops each "
           "(the first finished area, his sound test, the whole piece); and his word to finish the final plans. On sound: 15,000 credits each, in two steps; each build starts with a small first cap "
           "for a sound test, sent to him as videos he can listen to; nothing more is bought until he approves it; then the cap goes to 15,000. It asked whether the first cap is 2,000 or 3,000, "
           "recommended 3,000, and said that 2,000 would be written if he named none. On brackets: they are a feature of the v4 voice model, and the sound-effects generator takes plain descriptions; "
           "the sound test would carry three sounds made the bracket way on v4 beside the same three from the generator.")
