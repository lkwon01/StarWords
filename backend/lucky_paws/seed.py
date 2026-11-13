"""Seed private one-time draw codes. Run locally with AWS credentials.
Usage: python backend/lucky_paws/seed.py --table LuckyPawsDev --names names.txt
names.txt contains one participant display name or initials per line.
Codes are printed once; distribute privately. Do not commit output.
"""
import argparse
import hashlib
import secrets
import boto3
from botocore.exceptions import ClientError

parser=argparse.ArgumentParser()
parser.add_argument("--table",required=True)
parser.add_argument("--names",required=True)
args=parser.parse_args()
names=[n.strip() for n in open(args.names,encoding="utf-8") if n.strip()]
if not names or len(set(names))!=len(names):
    raise SystemExit("Names must be nonempty and unique.")
table=boto3.resource("dynamodb").Table(args.table)
print("NAME,CODE  (private: distribute individually)")
for name in names:
    code=secrets.token_urlsafe(24)
    pk="participant#"+hashlib.sha256(code.encode()).hexdigest()
    try:
        table.put_item(Item={"pk":pk,"kind":"participant","name":name},
                       ConditionExpression="attribute_not_exists(pk)")
    except ClientError:
        raise SystemExit("Unexpected duplicate key; stop and investigate.")
    print(f"{name},{code}")
