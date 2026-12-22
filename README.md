
# Imbue Lab Database

Path of Exile 1 gem and imbued support data.

## Data sources

- RePoE: https://repoe-fork.github.io/poe1.html
- PoE Wiki: https://www.poewiki.net/wiki/Imbued_gem

## Database structure

- skill-gems.json: Active skill gem records
- support-gems.json: Support gem records
- compatibility.json: Skill/support compatibility
- coin-rules.json: Imbue eligibility rules
- probabilities.json: Verified probability weights

## Data integrity

Never treat an unverified compatibility
or probability assumption as confirmed.

Every record should include its source
and verification status.
