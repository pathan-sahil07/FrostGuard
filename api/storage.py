import sqlite3
import json
import os
from fastapi import HTTPException


class Local:
    def db(self):
        db = sqlite3.connect(os.getenv("DB", "plans.db"))
        db.execute(
            "create table if not exists plans(token text primary key,v integer,data text)"
        )
        return db

    def get(self, key):
        with self.db() as db:
            row = db.execute("select data from plans where token=?", (key,)).fetchone()
            return row and json.loads(row[0])

    def save(self, key, row, v):
        with self.db() as db:
            result = (
                db.execute(
                    "update plans set v=?,data=? where token=? and v=?",
                    (v + 1, json.dumps(row), key, v),
                )
                if v
                else db.execute(
                    "insert or ignore into plans values(?,?,?)",
                    (key, 1, json.dumps(row)),
                )
            )
            if not result.rowcount:
                raise HTTPException(409, "Reload latest")


class Cloud:
    def table(self):
        import boto3

        return boto3.resource("dynamodb").Table(os.environ["TABLE"])

    def get(self, key):
        item = self.table().get_item(Key={"pk": key}, ConsistentRead=True).get("Item")
        return item and json.loads(item["data"])

    def save(self, key, row, v):
        t = self.table()
        try:
            args = (
                dict(ConditionExpression="v = :v", ExpressionAttributeValues={":v": v})
                if v
                else dict(ConditionExpression="attribute_not_exists(pk)")
            )
            t.put_item(Item=dict(pk=key, v=v + 1, data=json.dumps(row)), **args)
        except t.meta.client.exceptions.ConditionalCheckFailedException:
            raise HTTPException(409, "Reload latest")


def repository():
    return Cloud() if os.getenv("TABLE") else Local()
